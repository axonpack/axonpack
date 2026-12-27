package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.media.AudioManager
import android.media.AudioPlaybackConfiguration
import android.os.Build
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Counts how long any audio plays today, from the playback callback while the sharing service runs.
 * Android has no history of this, so time before sharing started is not known.
 */
internal object MediaTimer {
  private var playingSince: Long? = null
  private var callback: AudioManager.AudioPlaybackCallback? = null

  private fun key() = "media-" + SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

  fun start(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || callback != null) return
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val cb = object : AudioManager.AudioPlaybackCallback() {
      override fun onPlaybackConfigChanged(configs: MutableList<AudioPlaybackConfiguration>) {
        update(context, configs.isNotEmpty())
      }
    }
    callback = cb
    audio.registerAudioPlaybackCallback(cb, null)
    update(context, audio.activePlaybackConfigurations.isNotEmpty())
  }

  fun stop(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val cb = callback ?: return
    (context.getSystemService(Context.AUDIO_SERVICE) as AudioManager).unregisterAudioPlaybackCallback(cb)
    callback = null
    update(context, false)
  }

  // ponytail: a session that runs past midnight is booked to the day it ends on.
  @Synchronized
  private fun update(context: Context, playing: Boolean) {
    val now = System.currentTimeMillis()
    val since = playingSince
    if (playing && since == null) playingSince = now
    if (!playing && since != null) {
      val prefs = Prefs.of(context)
      prefs.edit().putLong(key(), prefs.getLong(key(), 0L) + (now - since)).apply()
      playingSince = null
    }
  }

  fun todayMs(context: Context): Long =
    Prefs.of(context).getLong(key(), 0L) + (playingSince?.let { System.currentTimeMillis() - it } ?: 0L)
}
