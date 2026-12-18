package com.keypulse.mapper.input

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.res.Configuration
import android.graphics.Path
import android.view.KeyEvent
import android.view.accessibility.AccessibilityEvent
import com.keypulse.mapper.data.KeyMapNode
import com.keypulse.mapper.data.ProfileStore

/**
 * No-root hardware keyboard & mouse event translator using AccessibilityService.
 * Injects taps, holds, and directional joystick drags without root access.
 */
class NoRootInputService : AccessibilityService() {

    private lateinit var profileStore: ProfileStore
    private var currentOrientation = "landscape"
    private var activePackage = ""
    private var mouseLookLocked = false
    private val heldKeys = mutableSetOf<Int>()

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        profileStore = ProfileStore(this)
        currentOrientation =
            if (resources.configuration.orientation == Configuration.ORIENTATION_PORTRAIT) "portrait" else "landscape"
    }

    fun reloadActiveProfile(packageName: String, orientation: String) {
        activePackage = packageName
        currentOrientation = orientation
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val pkg = event?.packageName?.toString() ?: return
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            if (profileStore.findByPackage(pkg) != null) {
                activePackage = pkg
            }
        }
    }

    override fun onKeyEvent(event: KeyEvent): Boolean {
        val profile = profileStore.findByPackage(activePackage) ?: profileStore.getActiveProfile()
        val nodes = profile.nodesFor(currentOrientation)
        val webCode = mapAndroidKeyCode(event.keyCode)

        // Check directional joystick / dpad keys first
        val dirNode = nodes.firstOrNull { n ->
            val d = n.directionKeys ?: return@firstOrNull false
            webCode == d.up || webCode == d.down || webCode == d.left || webCode == d.right
        }
        if (dirNode != null && event.action == KeyEvent.ACTION_DOWN) {
            dispatchDirectionalSwipe(dirNode, webCode)
            return true
        }

        val target = nodes.firstOrNull { it.keyCode == webCode } ?: return false

        when (event.action) {
            KeyEvent.ACTION_DOWN -> {
                if (target.type == "mouse_lock" && !heldKeys.contains(event.keyCode)) {
                    mouseLookLocked = !mouseLookLocked
                    return true
                }
                if (heldKeys.add(event.keyCode)) {
                    val holdMs = if (target.mode == "hold") 180L else 40L
                    dispatchTap(target.x, target.y, holdMs)
                }
                return true
            }
            KeyEvent.ACTION_UP -> {
                heldKeys.remove(event.keyCode)
                return true
            }
        }
        return false
    }

    fun onMouseLookDelta(node: KeyMapNode, dx: Float, dy: Float) {
        if (!mouseLookLocked) return
        val metrics = resources.displayMetrics
        val ax = (node.x / 100f) * metrics.widthPixels
        val ay = (node.y / 100f) * metrics.heightPixels
        val path = Path().apply {
            moveTo(ax, ay)
            lineTo(ax + dx * node.sensitivity, ay + dy * node.sensitivity)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 16L)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    private fun dispatchDirectionalSwipe(node: KeyMapNode, keyCode: String) {
        val d = node.directionKeys ?: return
        val metrics = resources.displayMetrics
        val cx = (node.x / 100f) * metrics.widthPixels
        val cy = (node.y / 100f) * metrics.heightPixels
        val radius = (node.sizeDp * metrics.density) * 0.36f

        val (ox, oy) = when (keyCode) {
            d.up -> 0f to -radius
            d.down -> 0f to radius
            d.left -> -radius to 0f
            d.right -> radius to 0f
            else -> 0f to 0f
        }
        val path = Path().apply {
            moveTo(cx, cy)
            lineTo(cx + ox, cy + oy)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 90L)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    private fun dispatchTap(percentX: Float, percentY: Float, durationMs: Long) {
        val metrics = resources.displayMetrics
        val px = (percentX / 100f) * metrics.widthPixels
        val py = (percentY / 100f) * metrics.heightPixels
        val path = Path().apply { moveTo(px, py) }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    private fun mapAndroidKeyCode(keyCode: Int): String = when (keyCode) {
        KeyEvent.KEYCODE_SPACE -> "Space"
        KeyEvent.KEYCODE_GRAVE -> "Backquote"
        KeyEvent.KEYCODE_SHIFT_LEFT -> "ShiftLeft"
        KeyEvent.KEYCODE_DPAD_UP -> "ArrowUp"
        KeyEvent.KEYCODE_DPAD_DOWN -> "ArrowDown"
        KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"
        KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight"
        else -> KeyEvent.keyCodeToString(keyCode).replace("KEYCODE_", "Key")
    }

    override fun onInterrupt() {
        heldKeys.clear()
        mouseLookLocked = false
    }

    override fun onDestroy() {
        super.onDestroy()
        instance = null
    }

    companion object {
        var instance: NoRootInputService? = null
            private set
    }
}
