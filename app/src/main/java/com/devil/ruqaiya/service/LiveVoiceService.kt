package com.devil.ruqaiya.service

import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.devil.ruqaiya.MainActivity
import com.devil.ruqaiya.RuqaiyaApp
import com.devil.ruqaiya.agent.GeminiLiveAgent

class LiveVoiceService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            GeminiLiveAgent.active?.stop("Live bondho Boss, notification theke")
            stopSelf(); return START_NOT_STICKY
        }
        val openPi = PendingIntent.getActivity(this, 301,
            Intent(this, MainActivity::class.java).apply { this.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val stopPi = PendingIntent.getService(this, 302,
            Intent(this, LiveVoiceService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notif = NotificationCompat.Builder(this, RuqaiyaApp.CHANNEL_BUBBLE_SERVICE)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle("Ruqaiya Live cholche")
            .setContentText("Mic on ache Boss")
            .setPriority(NotificationCompat.PRIORITY_LOW).setSilent(true).setOngoing(true)
            .setContentIntent(openPi)
            .addAction(android.R.drawable.ic_media_pause, "Stop", stopPi)
            .build()
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0
        ServiceCompat.startForeground(this, 909, notif, type)
        return START_STICKY
    }
    companion object { const val ACTION_STOP = "com.devil.ruqaiya.LIVE_STOP" }
}
