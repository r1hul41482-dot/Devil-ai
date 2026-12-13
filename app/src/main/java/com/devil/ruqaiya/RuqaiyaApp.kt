package com.devil.ruqaiya

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class RuqaiyaApp : Application() {
    override fun onCreate() {
        super.onCreate()
        installCrashLogger()
        createNotificationChannels()
    }

    private fun installCrashLogger() {
        val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            runCatching {
                val sw = StringWriter()
                throwable.printStackTrace(PrintWriter(sw))
                val stamp = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(Date())
                val report = buildString {
                    appendLine("=== RUQAIYA PRO CRASH REPORT ===")
                    appendLine("Time: $stamp")
                    appendLine("Thread: ${thread.name}")
                    appendLine("Device: ${Build.MANUFACTURER} ${Build.MODEL} (SDK ${Build.VERSION.SDK_INT})")
                    appendLine("Version: ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
                    appendLine()
                    appendLine(sw.toString())
                    appendLine("=================================")
                }
                val dir = getExternalFilesDir(null) ?: filesDir
                if (!dir.exists()) dir.mkdirs()
                File(dir, "crash.txt").writeText(report)
            }
            previousHandler?.uncaughtException(thread, throwable)
        }
    }

    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(NotificationManager::class.java) ?: return

            val wakeChannel = NotificationChannel(
                CHANNEL_WAKE_SERVICE,
                "Ruqaiya Always-On Voice",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Silent notification while Ruqaiya listens for Hey Devil / Ruqaiya"
                setSound(null, null)
                enableVibration(false)
            }

            val bubbleChannel = NotificationChannel(
                CHANNEL_BUBBLE_SERVICE,
                "Ruqaiya Floating Bubble",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Floating voice bubble over other apps"
                setSound(null, null)
                enableVibration(false)
            }

            val reminderChannel = NotificationChannel(
                CHANNEL_REMINDERS,
                "Ruqaiya Reminders & Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Reminders, alarms, and Boss To-Do alerts"
            }

            val healthChannel = NotificationChannel(
                CHANNEL_HEALTH,
                "Ruqaiya Health & Water",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Water & wellness reminders for Boss Rubel"
            }

            nm.createNotificationChannel(wakeChannel)
            nm.createNotificationChannel(bubbleChannel)
            nm.createNotificationChannel(reminderChannel)
            nm.createNotificationChannel(healthChannel)
        }
    }

    companion object {
        const val CHANNEL_WAKE_SERVICE = "ruqaiya_wake_channel"
        const val CHANNEL_BUBBLE_SERVICE = "ruqaiya_bubble_channel"
        const val CHANNEL_REMINDERS = "ruqaiya_reminder_channel"
        const val CHANNEL_HEALTH = "ruqaiya_health_channel"
    }
}
