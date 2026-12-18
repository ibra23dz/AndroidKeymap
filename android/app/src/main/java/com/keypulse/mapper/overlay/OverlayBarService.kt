package com.keypulse.mapper.overlay

import android.annotation.SuppressLint
import android.app.*
import android.content.Intent
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.*
import android.widget.*
import androidx.core.app.NotificationCompat
import com.keypulse.mapper.R
import com.keypulse.mapper.data.GameProfile
import com.keypulse.mapper.data.KeyMapNode
import com.keypulse.mapper.data.ProfileStore
import com.keypulse.mapper.input.NoRootInputService

class OverlayBarService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var profileStore: ProfileStore
    private lateinit var edgeHandle: View
    private lateinit var sidebarView: View
    private lateinit var canvasContainer: FrameLayout

    private var activeProfile: GameProfile? = null
    private var currentOrientation = "landscape"
    private var isSidebarOpen = false
    private var isEditMode = false

    @SuppressLint("InflateParams")
    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        profileStore = ProfileStore(this)
        activeProfile = profileStore.getActiveProfile()
        currentOrientation = resolveOrientation(resources.configuration.orientation)

        startForegroundNotification()
        attachMappingCanvas()
        attachLeftEdgeSwipeTrigger()
        inflateSidebar()
        renderNodes()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        activeProfile = profileStore.getActiveProfile()
        renderNodes()
        return START_STICKY
    }

    private fun startForegroundNotification() {
        val channelId = "keypulse_overlay"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                getString(R.string.notification_channel_name),
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
        val notification = NotificationCompat.Builder(this, channelId)
            .setContentTitle(getString(R.string.notification_title))
            .setContentText(getString(R.string.notification_text))
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setOngoing(true)
            .build()
        startForeground(101, notification)
    }

    /** Full-screen overlay hosting mapped buttons, joystick, d-pad, mouse lock, fire, aim */
    private fun attachMappingCanvas() {
        canvasContainer = FrameLayout(this)
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            overlayWindowType(),
            canvasFlags(editable = false),
            PixelFormat.TRANSLUCENT
        )
        windowManager.addView(canvasContainer, params)
    }

    /** Subtle edge strip along the left edge that opens the control bar on right swipe */
    @SuppressLint("ClickableViewAccessibility")
    private fun attachLeftEdgeSwipeTrigger() {
        val density = resources.displayMetrics.density
        edgeHandle = View(this).apply {
            setBackgroundResource(R.drawable.bg_edge_handle)
        }
        val params = WindowManager.LayoutParams(
            (18 * density).toInt(),
            (96 * density).toInt(),
            overlayWindowType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.START or Gravity.CENTER_VERTICAL
        }

        var downX = 0f
        edgeHandle.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downX = event.rawX
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    if (event.rawX - downX > 28f * density && !isSidebarOpen) {
                        toggleSidebar(open = true)
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (kotlin.math.abs(event.rawX - downX) < 12f * density && !isSidebarOpen) {
                        toggleSidebar(open = true)
                    }
                    true
                }
                else -> false
            }
        }
        windowManager.addView(edgeHandle, params)
    }

    @SuppressLint("InflateParams")
    private fun inflateSidebar() {
        sidebarView = LayoutInflater.from(this).inflate(R.layout.overlay_sidebar, null)

        sidebarView.findViewById<Button>(R.id.btnCloseSidebar).setOnClickListener {
            toggleSidebar(false)
        }
        val editSwitch = sidebarView.findViewById<Switch>(R.id.switchEditMode)
        editSwitch.setOnCheckedChangeListener { _, checked ->
            setEditMode(checked)
        }

        sidebarView.findViewById<Button>(R.id.btnAddButton).setOnClickListener { addControl("button", editSwitch) }
        sidebarView.findViewById<Button>(R.id.btnAddJoystick).setOnClickListener { addControl("joystick", editSwitch) }
        sidebarView.findViewById<Button>(R.id.btnAddDpad).setOnClickListener { addControl("dpad", editSwitch) }
        sidebarView.findViewById<Button>(R.id.btnAddMouseLock).setOnClickListener { addControl("mouse_lock", editSwitch) }
        sidebarView.findViewById<Button>(R.id.btnAddFire).setOnClickListener { addControl("fire", editSwitch) }
        sidebarView.findViewById<Button>(R.id.btnAddAim).setOnClickListener { addControl("aim", editSwitch) }

        sidebarView.findViewById<Button>(R.id.btnSaveProfile).setOnClickListener {
            activeProfile?.let { profile ->
                profileStore.saveProfile(profile)
                Toast.makeText(this, "Saved ${profile.name} ($currentOrientation)", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun addControl(type: String, editSwitch: Switch) {
        val profile = activeProfile ?: return
        profile.nodesFor(currentOrientation).add(KeyMapNode.createDefault(type))
        if (!editSwitch.isChecked) editSwitch.isChecked = true
        renderNodes()
    }

    private fun setEditMode(enabled: Boolean) {
        isEditMode = enabled
        val params = canvasContainer.layoutParams as WindowManager.LayoutParams
        params.flags = canvasFlags(enabled)
        windowManager.updateViewLayout(canvasContainer, params)
        for (i in 0 until canvasContainer.childCount) {
            (canvasContainer.getChildAt(i) as? MappingNodeView)?.setEditable(enabled)
        }
    }

    private fun renderNodes() {
        canvasContainer.removeAllViews()
        val profile = activeProfile ?: return
        sidebarView.findViewById<TextView>(R.id.tvOrientationBadge)?.text =
            "Layout: ${currentOrientation.replaceFirstChar { it.uppercase() }}"

        profile.nodesFor(currentOrientation).forEach { node ->
            val nodeView = MappingNodeView(
                context = this,
                node = node,
                editable = isEditMode,
                onNodeChanged = {
                    profileStore.saveProfile(profile)
                },
                onNodeLongPress = { tapped ->
                    // Cycle common action keybind on quick tap in Edit Mode
                    val cycle = listOf("Space", "KeyR", "KeyE", "KeyQ", "KeyC", "ShiftLeft")
                    val idx = cycle.indexOf(tapped.keyCode)
                    tapped.keyCode = cycle[(idx + 1) % cycle.size]
                    profileStore.saveProfile(profile)
                    renderNodes()
                }
            )
            canvasContainer.addView(nodeView)
        }
        NoRootInputService.instance?.reloadActiveProfile(profile.packageName, currentOrientation)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val nextOrientation = resolveOrientation(newConfig.orientation)
        if (nextOrientation != currentOrientation) {
            currentOrientation = nextOrientation
            renderNodes()
        }
    }

    private fun toggleSidebar(open: Boolean) {
        if (open == isSidebarOpen) return
        isSidebarOpen = open
        if (open) {
            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                overlayWindowType(),
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                PixelFormat.TRANSLUCENT
            ).apply { gravity = Gravity.START }
            windowManager.addView(sidebarView, params)
            edgeHandle.visibility = View.GONE
        } else {
            windowManager.removeView(sidebarView)
            edgeHandle.visibility = View.VISIBLE
        }
    }

    private fun canvasFlags(editable: Boolean): Int {
        val base = WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
        return if (editable) base else base or
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
    }

    private fun overlayWindowType(): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        else
            @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE

    private fun resolveOrientation(o: Int): String =
        if (o == Configuration.ORIENTATION_PORTRAIT) "portrait" else "landscape"

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        super.onDestroy()
        if (::canvasContainer.isInitialized) windowManager.removeView(canvasContainer)
        if (::edgeHandle.isInitialized) windowManager.removeView(edgeHandle)
        if (isSidebarOpen) windowManager.removeView(sidebarView)
    }
}
