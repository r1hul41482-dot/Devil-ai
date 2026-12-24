package com.devil.ruqaiya.service

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

class RuqaiyaAccessibilityService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private var cursorView: CyanCursorOverlayView? = null
    private var windowManager: WindowManager? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        windowManager = getSystemService(Context.WINDOW_SERVICE) as? WindowManager
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // Privacy rule: never monitor passively; never touch password fields.
    }

    override fun onInterrupt() {}

    override fun onDestroy() {
        removeCyanCursor()
        if (instance === this) instance = null
        super.onDestroy()
    }

    private fun showCyanCursor(x: Float, y: Float) {
        handler.post {
            val wm = windowManager ?: return@post
            if (cursorView == null) {
                cursorView = CyanCursorOverlayView(this)
                val params = WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT
                ).apply {
                    gravity = Gravity.TOP or Gravity.START
                    this.x = (x - 28).toInt()
                    this.y = (y - 28).toInt()
                }
                runCatching { wm.addView(cursorView, params) }
            } else {
                val lp = cursorView?.layoutParams as? WindowManager.LayoutParams ?: return@post
                lp.x = (x - 28).toInt()
                lp.y = (y - 28).toInt()
                runCatching { wm.updateViewLayout(cursorView, lp) }
            }
            handler.removeCallbacks(hideCursorRunnable)
            handler.postDelayed(hideCursorRunnable, 1800L)
        }
    }

    private val hideCursorRunnable = Runnable { removeCyanCursor() }

    private fun removeCyanCursor() {
        handler.post {
            val view = cursorView ?: return@post
            runCatching { windowManager?.removeViewImmediate(view) }
            cursorView = null
        }
    }

    fun tapAt(x: Float, y: Float) {
        showCyanCursor(x, y)
        val path = Path().apply { moveTo(x, y) }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 60L)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    fun scrollForward() {
        val dm = resources.displayMetrics
        val cx = dm.widthPixels / 2f
        val startY = dm.heightPixels * 0.72f
        val endY = dm.heightPixels * 0.28f
        showCyanCursor(cx, startY)
        val path = Path().apply {
            moveTo(cx, startY)
            lineTo(cx, endY)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 280L)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    /**
     * Explicit command flow:
     * "WhatsApp kholo Khan Baba ke search koro" -> Launch WhatsApp -> Tap search_view -> Type contact name ONLY.
     * Never captures password nodes and NEVER auto-sends without Boss confirmation.
     */
    fun openWhatsAppAndSearchName(contactName: String): Boolean {
        val launch = packageManager.getLaunchIntentForPackage("com.whatsapp") ?: return false
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        startActivity(launch)

        handler.postDelayed({
            val root = rootInActiveWindow ?: return@postDelayed
            val searchNode = findNodeByIdsOrDesc(
                root,
                listOf("com.whatsapp:id/menuitem_search", "com.whatsapp:id/search_icon", "Search")
            )
            if (searchNode != null) {
                val rect = android.graphics.Rect()
                searchNode.getBoundsInScreen(rect)
                showCyanCursor(rect.centerX().toFloat(), rect.centerY().toFloat())
                searchNode.performAction(AccessibilityNodeInfo.ACTION_CLICK)
            }
            handler.postDelayed({
                val activeRoot = rootInActiveWindow ?: return@postDelayed
                val editNode = findEditableSafeNode(activeRoot)
                if (editNode != null) {
                    val rect = android.graphics.Rect()
                    editNode.getBoundsInScreen(rect)
                    showCyanCursor(rect.centerX().toFloat(), rect.centerY().toFloat())
                    val args = Bundle().apply {
                        putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, contactName)
                    }
                    editNode.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
                }
            }, 900L)
        }, 1200L)
        return true
    }


    fun tapWhatsAppCall(video: Boolean) {
        val targets = if (video) listOf("com.whatsapp:id/menuitem_video_call", "Video call")
                      else listOf("com.whatsapp:id/menuitem_audio_call", "Voice call", "Audio call")
        for (d in listOf(1800L, 2800L, 4000L)) handler.postDelayed({
            val root = rootInActiveWindow ?: return@postDelayed
            val node = findNodeByIdsOrDesc(root, targets) ?: return@postDelayed
            val rect = android.graphics.Rect(); node.getBoundsInScreen(rect)
            showCyanCursor(rect.centerX().toFloat(), rect.centerY().toFloat())
            var n: AccessibilityNodeInfo? = node
            while (n != null) { if (n.isClickable && n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return@postDelayed; n = n.parent }
            tapAt(rect.centerX().toFloat(), rect.centerY().toFloat())
        }, d)
    }

    fun scrollBackward() {
        val dm = resources.displayMetrics
        val cx = dm.widthPixels / 2f
        val path = Path().apply { moveTo(cx, dm.heightPixels * 0.28f); lineTo(cx, dm.heightPixels * 0.72f) }
        dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0L, 280L)).build(), null, null)
    }

    fun tapText(target: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val node = findNodeByIdsOrDesc(root, listOf(target)) ?: return false
        val rect = android.graphics.Rect(); node.getBoundsInScreen(rect)
        showCyanCursor(rect.centerX().toFloat(), rect.centerY().toFloat())
        var n: AccessibilityNodeInfo? = node
        while (n != null) {
            if (n.isClickable && n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true
            n = n.parent
        }
        tapAt(rect.centerX().toFloat(), rect.centerY().toFloat())
        return true
    }

    fun typeText(text: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val node = findEditableSafeNode(root) ?: return false
        node.performAction(AccessibilityNodeInfo.ACTION_FOCUS)
        val args = Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text) }
        return node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    fun openAppByName(name: String): Boolean {
        val known = mapOf("whatsapp" to "com.whatsapp", "youtube" to "com.google.android.youtube",
            "chrome" to "com.android.chrome", "camera" to "com.android.camera2",
            "gallery" to "com.google.android.apps.photos", "settings" to "com.android.settings",
            "telegram" to "org.telegram.messenger", "gmail" to "com.google.android.gm",
            "maps" to "com.google.android.apps.maps", "play store" to "com.android.vending")
        val lower = name.lowercase().trim()
        var pkg = known.entries.firstOrNull { lower.contains(it.key) }?.value
        if (pkg == null) {
            val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            pkg = packageManager.queryIntentActivities(intent, 0).firstOrNull {
                it.loadLabel(packageManager).toString().lowercase().contains(lower) ||
                lower.contains(it.loadLabel(packageManager).toString().lowercase())
            }?.activityInfo?.packageName
        }
        val launch = pkg?.let { packageManager.getLaunchIntentForPackage(it) } ?: return false
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        startActivity(launch)
        return true
    }


    fun screenTexts(): List<String> {
        val root = rootInActiveWindow ?: return emptyList()
        val out = LinkedHashSet<String>()
        val q = ArrayDeque<AccessibilityNodeInfo>(); q.add(root)
        while (q.isNotEmpty()) {
            val n = q.removeFirst()
            if (!n.isPassword && n.isVisibleToUser) {
                val t = (n.text?.toString() ?: n.contentDescription?.toString() ?: "").trim()
                if (t.length in 1..60) out.add(t)
            }
            for (i in 0 until n.childCount) n.getChild(i)?.let { q.add(it) }
        }
        return out.take(40)
    }
    fun pressBack() = performGlobalAction(GLOBAL_ACTION_BACK)
    fun pressHome() = performGlobalAction(GLOBAL_ACTION_HOME)
    fun pressRecents() = performGlobalAction(GLOBAL_ACTION_RECENTS)

    private fun findNodeByIdsOrDesc(
        root: AccessibilityNodeInfo,
        targets: List<String>
    ): AccessibilityNodeInfo? {
        for (target in targets) {
            if (target.contains(":id/")) {
                val byId = root.findAccessibilityNodeInfosByViewId(target)
                if (!byId.isNullOrEmpty()) return byId.first()
            }
        }
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        while (queue.isNotEmpty()) {
            val node = queue.removeFirst()
            if (!node.isPassword) {
                val desc = node.contentDescription?.toString().orEmpty()
                val text = node.text?.toString().orEmpty()
                if (targets.any { t ->
                        desc.contains(t, ignoreCase = true) || text.contains(t, ignoreCase = true)
                    }
                ) {
                    return node
                }
            }
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { queue.add(it) }
            }
        }
        return null
    }

    private fun findEditableSafeNode(root: AccessibilityNodeInfo): AccessibilityNodeInfo? {
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        while (queue.isNotEmpty()) {
            val node = queue.removeFirst()
            if (node.isEditable && !node.isPassword) {
                return node
            }
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { queue.add(it) }
            }
        }
        return null
    }

    private class CyanCursorOverlayView(context: Context) : View(context) {
        private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#22D3EE")
            style = Paint.Style.STROKE
            strokeWidth = 6f
        }
        private val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#AA22D3EE")
            style = Paint.Style.FILL
        }

        override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
            setMeasuredDimension(56, 56)
        }

        override fun onDraw(canvas: Canvas) {
            canvas.drawCircle(28f, 28f, 22f, ringPaint)
            canvas.drawCircle(28f, 28f, 9f, dotPaint)
        }
    }

    fun lockScreen()=performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN)
    fun openNotifications()=performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS)
    fun openQuickSettings()=performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS)
    fun splitScreen()=performGlobalAction(GLOBAL_ACTION_TOGGLE_SPLIT_SCREEN)
    fun takeScreenshot()=if(android.os.Build.VERSION.SDK_INT>=28)performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT)else false
    fun powerMenu()=performGlobalAction(GLOBAL_ACTION_POWER_DIALOG)
    fun swipe(h:Boolean,fwd:Boolean){
        val dm=resources.displayMetrics
        val cx=dm.widthPixels/2f
        val cy=dm.heightPixels/2f
        val p=Path()
        if(h){p.moveTo(if(fwd)dm.widthPixels*0.8f else dm.widthPixels*0.2f,cy);p.lineTo(if(fwd)dm.widthPixels*0.2f else dm.widthPixels*0.8f,cy)}
        else{p.moveTo(cx,if(fwd)dm.heightPixels*0.72f else dm.heightPixels*0.28f);p.lineTo(cx,if(fwd)dm.heightPixels*0.28f else dm.heightPixels*0.72f)}
        dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(p,0L,280L)).build(),null,null)
    }
    fun tapCenter(long:Boolean=false){
        val dm=resources.displayMetrics
        val p=Path().apply{moveTo(dm.widthPixels/2f,dm.heightPixels/2f)}
        dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(p,0L,if(long)700L else 60L)).build(),null,null)
    }
    fun editAction(a:Int):Boolean{
        val r=rootInActiveWindow?:return false
        val n=r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)?:findEditableSafeNode(r)?:return false
        return n.performAction(a)
    }

    companion object {
        fun tap(x: Int, y: Int): Boolean { val path = android.graphics.Path().apply { moveTo(x.toFloat(), y.toFloat()) }; val g = android.accessibilityservice.GestureDescription.Builder().addStroke(android.accessibilityservice.GestureDescription.StrokeDescription(path, 0, 100)).build(); return instance?.dispatchGesture(g, null, null) ?: false }
        fun scrollDown(): Boolean { val n = instance?.rootInActiveWindow ?: return false; return n.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD) }
        fun scrollUp(): Boolean { val n = instance?.rootInActiveWindow ?: return false; return n.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD) }
        fun typeText(txt: String): Boolean { val n = instance?.rootInActiveWindow?.findFocus(android.view.accessibility.AccessibilityNodeInfo.FOCUS_INPUT) ?: return false; val b = android.os.Bundle().apply { putCharSequence(android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, txt) }; return n.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SET_TEXT, b) }
        fun pressBack() = instance?.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_BACK)
        fun pressHome() = instance?.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_HOME)
        fun pressRecent() = instance?.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_RECENTS)
        fun clickByText(txt: String): Boolean { val r = instance?.rootInActiveWindow ?: return false; val l = r.findAccessibilityNodeInfosByText(txt); for (n in l) { if (n.isClickable) { n.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK); return true } }; return false }

        @Volatile
        var instance: RuqaiyaAccessibilityService? = null
            private set

        fun isEnabled(context: Context): Boolean {
            if (instance != null) return true
            val enabledServices = Settings.Secure.getString(
                context.contentResolver,
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            ) ?: return false
            return enabledServices.contains(context.packageName)
        }

        fun openAccessibilitySettings(context: Context) {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        }
    }
}
