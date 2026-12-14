package expo.modules.pocketmetroserver

import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.os.Build
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.zip.ZipInputStream

private const val PICK_BUNDLE_REQUEST = 4621

class PocketMetroModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)
  private var pendingPicker: Promise? = null
  private val listener: (PocketMetroService.State) -> Unit = { sendEvent("onStateChange", it.toMap()) }

  override fun definition() = ModuleDefinition {
    Name("PocketMetroServer")
    Events("onStateChange")

    OnStartObserving { PocketMetroService.listeners.add(listener) }
    OnStopObserving { PocketMetroService.listeners.remove(listener) }
    OnDestroy {
      PocketMetroService.listeners.remove(listener)
      pendingPicker?.resolve(null)
      pendingPicker = null
    }

    AsyncFunction("start") Coroutine { updateDir: String, port: Int, appLabel: String ->
      val directory = privateDirectory(updateDir)
      require(directory.isDirectory && port in 1..65535) { "Invalid server configuration" }
      withContext(Dispatchers.Main) {
        PocketMetroService.start(context, directory, port, appLabel).await().toMap()
      }
    }

    AsyncFunction("stop") Coroutine { ->
      withContext(Dispatchers.Main) {
        val stopped = CompletableDeferred<Unit>()
        val onState: (PocketMetroService.State) -> Unit = { if (!it.running) stopped.complete(Unit) }
        PocketMetroService.listeners.add(onState)
        try {
          val stopping = context.stopService(Intent(context, PocketMetroService::class.java))
          if (stopping && PocketMetroService.isRunning) stopped.await()
        } finally {
          PocketMetroService.listeners.remove(onState)
        }
      }
    }

    Function("isRunning") { PocketMetroService.isRunning }
    Function("getState") { PocketMetroService.state.toMap() }
    Function("getServerLog") { PocketMetroServer.logEntries() }
    Function("clearServerLog") { PocketMetroServer.clearLog() }

    AsyncFunction("pickBundle") { initialUri: String?, promise: Promise ->
      check(pendingPicker == null) { "The bundle picker is already open" }
      val activity = requireNotNull(appContext.currentActivity)
      val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
        addCategory(Intent.CATEGORY_OPENABLE)
        type = "*/*"
        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream"))
        if (Build.VERSION.SDK_INT >= 26 && initialUri != null) {
          putExtra(DocumentsContract.EXTRA_INITIAL_URI, Uri.parse(initialUri))
        }
      }
      pendingPicker = promise
      try {
        activity.startActivityForResult(intent, PICK_BUNDLE_REQUEST)
      } catch (error: Exception) {
        pendingPicker = null
        throw error
      }
    }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)

    OnActivityResult { _, (requestCode, resultCode, data) ->
      if (requestCode == PICK_BUNDLE_REQUEST) {
        val promise = pendingPicker
        pendingPicker = null
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) {
          promise?.resolve(null)
        } else {
          val displayName = runCatching {
            context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
              if (it.moveToFirst()) it.getString(0) else null
            }
          }.getOrNull()
          promise?.resolve(mapOf("uri" to uri.toString(), "name" to (displayName ?: "update.zip")))
        }
      }
    }

    Function("notificationsEnabled") {
      val manager = context.getSystemService(NotificationManager::class.java)
      manager.areNotificationsEnabled() && (Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
        manager.getNotificationChannel(PocketMetroService.CHANNEL_ID)?.importance != NotificationManager.IMPORTANCE_NONE)
    }

    AsyncFunction("openNotificationSettings") {
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
      }
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    AsyncFunction("listDebuggableApps") {
      val manager = context.packageManager
      @Suppress("DEPRECATION")
      manager.getInstalledApplications(0).mapNotNull { app ->
        if (app.packageName == context.packageName || app.flags and ApplicationInfo.FLAG_DEBUGGABLE == 0 ||
          manager.getLaunchIntentForPackage(app.packageName) == null
        ) return@mapNotNull null

        mapOf(
          "packageName" to app.packageName,
          "label" to app.loadLabel(manager).toString(),
          "versionName" to manager.getPackageInfo(app.packageName, 0).versionName,
          "iconBase64" to runCatching {
            val icon = app.loadIcon(manager)
            val bitmap = Bitmap.createBitmap(48, 48, Bitmap.Config.ARGB_8888)
            try {
              icon.setBounds(0, 0, bitmap.width, bitmap.height)
              icon.draw(Canvas(bitmap))
              ByteArrayOutputStream().use { buffer ->
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, buffer)
                Base64.encodeToString(buffer.toByteArray(), Base64.NO_WRAP)
              }
            } finally {
              bitmap.recycle()
            }
          }.getOrNull()
        )
      }.sortedBy { it["label"].orEmpty().lowercase() }
    }

    AsyncFunction("launchApp") { packageName: String ->
      val intent = requireNotNull(context.packageManager.getLaunchIntentForPackage(packageName)) {
        "This app cannot be opened"
      }
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    AsyncFunction("openUrl") { url: String, packageName: String? ->
      val uri = Uri.parse(url)
      val server = Uri.parse(uri.getQueryParameter("url").orEmpty())
      require(uri.host == "expo-development-client" && server.scheme == "http" && server.host == "127.0.0.1") {
        "Expected an Expo dev-client link to localhost"
      }
      context.startActivity(Intent(Intent.ACTION_VIEW, uri).setPackage(packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    AsyncFunction("unzip") Coroutine { sourceUri: String, destDir: String ->
      withContext(Dispatchers.IO) { unzip(sourceUri, privateDirectory(destDir)) }
    }
  }

  private fun privateDirectory(path: String): File {
    val uri = Uri.parse(path)
    require(uri.scheme == null || uri.scheme == "file") { "Expected an internal file path" }
    val target = File(requireNotNull(uri.path)).canonicalFile
    val files = context.filesDir.canonicalFile
    require(target.path.startsWith(files.path + File.separator)) { "Expected a private app directory" }
    return target
  }

  private fun unzip(sourceUri: String, destination: File): Double {
    val uri = Uri.parse(sourceUri)
    val input = when (uri.scheme) {
      "content" -> context.contentResolver.openInputStream(uri)
      "file", null -> File(requireNotNull(uri.path)).inputStream()
      else -> null
    } ?: error("Could not open the zip")
    var size = 0L
    val buffer = ByteArray(64 * 1024)
    ZipInputStream(input.buffered()).use { zip ->
      require(destination.mkdirs()) { "Expected a new extraction directory" }
      val seen = mutableSetOf<String>()
      var entries = 0
      while (true) {
        val entry = zip.nextEntry ?: break
        check(++entries <= 50_000) { "Zip contains too many files" }
        val name = entry.name
        if (entry.isDirectory && (name == "./" || name == ".")) continue
        val target = File(destination, name).canonicalFile
        require(!name.startsWith('/') && '\\' !in name && target.path.startsWith(destination.path + File.separator)) {
          "Unsafe path in zip: $name"
        }
        require(seen.add(target.path)) { "Duplicate path in zip: $name" }
        if (entry.isDirectory) {
          check(target.isDirectory || target.mkdirs()) { "Cannot create a zip directory" }
        } else {
          val parent = requireNotNull(target.parentFile)
          check(parent.isDirectory || parent.mkdirs()) { "Cannot create the zip file's directory" }
          check(target.createNewFile()) { "Cannot replace an existing zip entry" }
          target.outputStream().buffered().use { output ->
            while (true) {
              val count = zip.read(buffer)
              if (count < 0) break
              size += count
              check(size <= 1_073_741_824) { "Zip exceeds 1 GiB after extraction" }
              output.write(buffer, 0, count)
            }
          }
        }
        zip.closeEntry()
      }
      require(seen.isNotEmpty()) { "The zip is empty or invalid" }
    }
    return size.toDouble()
  }
}
