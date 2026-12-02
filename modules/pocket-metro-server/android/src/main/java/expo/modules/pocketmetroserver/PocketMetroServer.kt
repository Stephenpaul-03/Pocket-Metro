package expo.modules.pocketmetroserver

import android.net.Uri
import android.os.SystemClock
import android.util.Log
import fi.iki.elonen.NanoHTTPD
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.util.ArrayDeque
import java.util.UUID

internal class PocketMetroServer(private val directory: File, private val port: Int, appLabel: String) :
  NanoHTTPD("127.0.0.1", port) {

  private val index = JSONObject(File(directory, "serve-index.json").readText())
  private val bundlePath = index.getString("bundlePath")
  private val bundle = childFile(bundlePath).also { require(it.isFile) { "Bundle file is missing" } }
  private val assetPaths = index.getJSONObject("assets")
  private val meta = index.getJSONObject("meta")
  val shortSha: String = meta.optString("gitSha", "unknown").take(7)
  private val manifest = buildManifest(appLabel)

  override fun serve(session: IHTTPSession): Response {
    val startTime = SystemClock.elapsedRealtime()
    val path = session.uri
    val response = try {
      route(session, path)
    } catch (error: Exception) {
      Log.w("PocketMetro", "Could not serve request", error)
      plain(Response.Status.INTERNAL_ERROR, "Could not read the update")
    }
    if (session.method == Method.HEAD) {
      // NanoHTTPD 2.3.1 sends the stream even for HEAD. Keep the length but supply no bytes.
      response.close()
      response.data = ByteArrayInputStream(ByteArray(0))
    }
    response.addHeader("Cache-Control", "private, max-age=0")
    val elapsed = SystemClock.elapsedRealtime() - startTime
    val status = response.status.requestStatus
    Log.i("PocketMetro", "${session.method} $path $status ${elapsed}ms")
    synchronized(requests) {
      if (requests.size == 100) requests.removeFirst()
      requests.addLast(mapOf("method" to session.method.name, "path" to path, "status" to status, "ms" to elapsed))
    }
    return response
  }

  override fun useGzipWhenAccepted(response: Response): Boolean =
    response.requestMethod != Method.HEAD && super.useGzipWhenAccepted(response)

  private fun route(session: IHTTPSession, path: String): Response {
    if (session.method != Method.GET && session.method != Method.HEAD) {
      return plain(Response.Status.METHOD_NOT_ALLOWED, "Use GET or HEAD")
    }
    return when {
      path == "/status" -> plain(Response.Status.OK, "packager-status:running")
      path == "/$bundlePath" || path.endsWith(".bundle") -> stream(bundle, "application/javascript")
      path.startsWith("/assets/") -> {
        val relative = assetPaths.optString(path)
        if (relative.isEmpty()) plain(Response.Status.NOT_FOUND, "Asset not in this update")
        else stream(childFile(relative), contentType(path))
      }
      path == "/" || path == "/manifest" || path == "/index.exp" ||
        session.headers.containsKey("expo-dev-client-id") ||
        session.headers["expo-platform"] == "android" &&
        session.headers["accept"]?.contains("application/expo+json") == true -> manifestResponse(session)
      else -> plain(Response.Status.NOT_FOUND, "No route for this path")
    }
  }

  // Checked Expo CLI 54.0.23 and expo-dev-client 6.0.21 (Android launcher HEAD and JSON parser).
  private fun buildManifest(appLabel: String): String {
    val config = index.optJSONObject("manifest") ?: JSONObject()
    if (config.isNull("name") || config.optString("name").isBlank()) {
      // Android's recent-app registry expects the manifest name to be present.
      config.put("name", meta.optString("appName", appLabel))
    }
    if (config.isNull("sdkVersion")) config.put("sdkVersion", "54.0.0")
    val host = "127.0.0.1:$port"
    val appPackage = meta.optString("package", "unknown")
    val runtime = (config.optJSONObject("android")?.opt("runtimeVersion")
      ?: config.opt("runtimeVersion")).let { value ->
      when (value) {
        is String -> value
        is JSONObject -> when (value.optString("policy")) {
          "fingerprint" -> meta.optString("fingerprint", "UNVERSIONED")
          "appVersion" -> config.optString("version", "1.0.0")
          "nativeVersion" -> config.optString("version", "1.0.0") + "(" +
            (config.optJSONObject("android")?.optString("versionCode", "1") ?: "1") + ")"
          else -> "exposdk:${config.optString("sdkVersion", "54.0.0")}"
        }
        else -> "exposdk:${config.optString("sdkVersion", "54.0.0")}"
      }
    }
    val bundleUrl = "http://$host/${Uri.encode(bundlePath, "/")}?platform=android&dev=false&minify=false"
    return JSONObject()
      .put("id", UUID.nameUUIDFromBytes("$appPackage/${directory.name}".toByteArray()).toString())
      .put("createdAt", meta.getString("createdAt"))
      .put("runtimeVersion", runtime)
      .put("launchAsset", JSONObject().put("key", "bundle")
        .put("contentType", "application/javascript").put("url", bundleUrl))
      .put("assets", JSONArray())
      .put("metadata", JSONObject())
      .put("extra", JSONObject()
        .put("eas", config.optJSONObject("extra")?.optJSONObject("eas") ?: JSONObject())
        .put("expoClient", config.put("hostUri", host))
        .put("expoGo", JSONObject().put("debuggerHost", host)
          .put("developer", JSONObject().put("tool", "expo-cli"))
          .put("packagerOpts", JSONObject().put("dev", true))
          .put("mainModuleName", bundlePath))
        .put("scopeKey", "@anonymous/${config.optString("slug", appPackage)}"))
      .toString()
  }

  private fun manifestResponse(session: IHTTPSession): Response {
    val types = setOf("application/expo+json", "application/json", "multipart/mixed", "text/plain")
    val selected = session.headers["accept"].orEmpty().split(',')
      .map { it.trim().split(';') }
      .map { parts ->
        val quality = parts.drop(1).firstOrNull { it.trim().startsWith("q=") }
          ?.substringAfter('=')?.toDoubleOrNull() ?: 1.0
        parts.first().lowercase() to quality
      }
      .filter { (type, quality) -> type in types && quality > 0 }
      .maxByOrNull { it.second }?.first ?: "text/plain"
    val response = if (selected == "multipart/mixed") {
      val boundary = "formdata-${UUID.randomUUID()}"
      val body = "--$boundary\r\nContent-Disposition: form-data; name=\"manifest\"\r\n" +
        "Content-Type: application/json\r\n\r\n$manifest\r\n--$boundary--\r\n\r\n"
      newFixedLengthResponse(Response.Status.OK, "$selected; boundary=$boundary", body)
    } else {
      newFixedLengthResponse(Response.Status.OK, selected, manifest)
    }
    response.addHeader("expo-protocol-version", "0")
    response.addHeader("expo-sfv-version", "0")
    return response
  }

  private fun childFile(relative: String): File {
    val file = File(directory, relative).canonicalFile
    require(file.path.startsWith(directory.path + File.separator)) { "Invalid file in update index" }
    return file
  }

  private fun stream(file: File, mime: String): Response {
    if (!file.isFile) return plain(Response.Status.NOT_FOUND, "Update file is missing")
    return newFixedLengthResponse(Response.Status.OK, mime, file.inputStream(), file.length())
  }

  private fun plain(status: Response.Status, text: String) =
    newFixedLengthResponse(status, "text/plain", text)

  private fun contentType(path: String) = when (path.substringAfterLast('.').lowercase()) {
    "png" -> "image/png"
    "jpg", "jpeg" -> "image/jpeg"
    "gif" -> "image/gif"
    "webp" -> "image/webp"
    "svg" -> "image/svg+xml"
    "ttf" -> "font/ttf"
    "otf" -> "font/otf"
    "json" -> "application/json"
    "mp3" -> "audio/mpeg"
    "mp4" -> "video/mp4"
    else -> "application/octet-stream"
  }

  companion object {
    private val requests = ArrayDeque<Map<String, Any>>()
    fun requestLog(): List<Map<String, Any>> = synchronized(requests) { requests.toList() }
  }
}
