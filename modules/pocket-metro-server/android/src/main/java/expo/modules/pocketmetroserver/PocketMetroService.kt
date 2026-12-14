package expo.modules.pocketmetroserver

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import kotlinx.coroutines.CompletableDeferred
import java.io.File
import java.net.BindException
import java.util.concurrent.CopyOnWriteArraySet

class PocketMetroService : Service() {
  internal data class State(val running: Boolean = false, val port: Int? = null, val updateId: String? = null, val packageName: String? = null) {
    fun toMap() = mapOf("running" to running, "port" to port, "updateId" to updateId, "packageName" to packageName)
  }

  private var server: PocketMetroServer? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action != ACTION_START) {
      stopServing()
      stopSelf()
      return START_NOT_STICKY
    }

    val request = pendingStart
    try {
      val directory = File(requireNotNull(intent.getStringExtra("directory"))).canonicalFile
      val port = intent.getIntExtra("port", 8081)
      val label = intent.getStringExtra("appLabel").orEmpty()
      val starting = notification("Starting Pocket Metro…")
      if (Build.VERSION.SDK_INT >= 34) {
        startForeground(NOTIFICATION_ID, starting, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      } else {
        startForeground(NOTIFICATION_ID, starting)
      }
      PocketMetroServer.writeLog("INFO", "Loading bundle for $label")
      for (candidate in (port..minOf(port + 9, 65535)).toList() + 0) {
        val replacement = PocketMetroServer(directory, candidate, label)
        val previous = server
        if (previous != null) {
          previous.stop()
          server = null
        }
        try {
          replacement.start(0)
          server = replacement
          break
        } catch (error: BindException) {
          replacement.stop()
          if (candidate == 0) throw error
          PocketMetroServer.writeLog("WARN", "Port $candidate is busy")
        }
      }
      val replacement = checkNotNull(server)
      val actualPort = replacement.listeningPort
      PocketMetroServer.writeLog("INFO", "Serving $label · ${replacement.shortSha} on http://127.0.0.1:$actualPort")
      getSystemService(NotificationManager::class.java).notify(
        NOTIFICATION_ID, notification("Serving $label · ${replacement.shortSha} on :$actualPort")
      )
      publish(State(true, actualPort, directory.name, directory.parentFile?.name))
      request?.complete(state)
    } catch (error: Exception) {
      Log.e("PocketMetro", "Server start failed", error)
      PocketMetroServer.writeLog("ERROR", "Server start failed: ${error.message.orEmpty()}")
      request?.completeExceptionally(error)
      stopServing()
      stopSelf()
    } finally {
      if (pendingStart === request) pendingStart = null
    }
    return START_NOT_STICKY
  }

  private fun notification(message: String): Notification {
    val manager = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(NotificationChannel(CHANNEL_ID, "Pocket Metro server", NotificationManager.IMPORTANCE_LOW))
    }
    val stop = PendingIntent.getService(this, 0, Intent(this, javaClass).setAction(ACTION_STOP),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL_ID) else Notification.Builder(this)
    return builder.setContentTitle(message)
      .setSmallIcon(android.R.drawable.stat_sys_upload)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .addAction(Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stop).build())
      .build()
  }

  private fun stopServing() {
    server?.let {
      it.stop()
      PocketMetroServer.writeLog("INFO", "Server stopped")
    }
    server = null
    publish(State())
    stopForeground(STOP_FOREGROUND_REMOVE)
  }

  override fun onDestroy() {
    stopServing()
    pendingStart?.completeExceptionally(IllegalStateException("Server stopped before it could start"))
    pendingStart = null
    super.onDestroy()
  }

  companion object {
    internal const val CHANNEL_ID = "pocket_metro_server"
    private const val NOTIFICATION_ID = 8081
    private const val ACTION_START = "pocketmetro.START"
    private const val ACTION_STOP = "pocketmetro.STOP"
    @Volatile internal var state = State()
      private set
    val isRunning: Boolean get() = state.running
    internal val listeners = CopyOnWriteArraySet<(State) -> Unit>()
    private var pendingStart: CompletableDeferred<State>? = null

    // Service lifecycle and start requests share Android's main thread.
    internal fun start(context: Context, directory: File, port: Int, label: String): CompletableDeferred<State> {
      check(pendingStart == null) { "The server is already starting" }
      val pending = CompletableDeferred<State>()
      pendingStart = pending
      try {
        val intent = Intent(context, PocketMetroService::class.java).setAction(ACTION_START)
          .putExtra("directory", directory.path).putExtra("port", port).putExtra("appLabel", label)
        if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent) else context.startService(intent)
      } catch (error: Exception) {
        pendingStart = null
        pending.completeExceptionally(error)
      }
      return pending
    }

    private fun publish(next: State) {
      if (next == state) return
      state = next
      listeners.forEach { it(next) }
    }
  }
}
