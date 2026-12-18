package com.keypulse.mapper.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import com.keypulse.mapper.data.KeyMapNode
import kotlin.math.max
import kotlin.math.min

/**
 * Custom overlay node supporting free touch dragging to move and a corner handle
 * to resize dynamically when Edit Mode is turned on.
 */
@SuppressLint("ViewConstructor")
class MappingNodeView(
    context: Context,
    val node: KeyMapNode,
    private var editable: Boolean,
    private val onNodeChanged: (KeyMapNode) -> Unit,
    private val onNodeLongPress: (KeyMapNode) -> Unit
) : View(context) {

    private val density = resources.displayMetrics.density
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2f * density
    }
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textAlign = Paint.Align.CENTER
        typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
    }
    private val handlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#F59E0B")
        style = Paint.Style.FILL
    }
    private val dashEffect = DashPathEffect(floatArrayOf(6f * density, 4f * density), 0f)

    private var dragMode = 0 // 0=none, 1=move, 2=resize
    private var startRawX = 0f
    private var startRawY = 0f
    private var startMarginX = 0
    private var startMarginY = 0
    private var startSizePx = 0

    init {
        isClickable = editable
        applyLayoutParams()
    }

    fun setEditable(enabled: Boolean) {
        editable = enabled
        isClickable = enabled
        invalidate()
    }

    fun applyLayoutParams() {
        val parentW = (parent as? View)?.width ?: resources.displayMetrics.widthPixels
        val parentH = (parent as? View)?.height ?: resources.displayMetrics.heightPixels
        val sizePx = (node.sizeDp * density).toInt()
        val left = ((node.x / 100f) * parentW - sizePx / 2f).toInt()
        val top = ((node.y / 100f) * parentH - sizePx / 2f).toInt()

        layoutParams = FrameLayout.LayoutParams(sizePx, sizePx).apply {
            leftMargin = max(0, min(parentW - sizePx, left))
            topMargin = max(0, min(parentH - sizePx, top))
        }
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val cx = width / 2f
        val cy = height / 2f
        val radius = min(width, height) / 2f - 4f * density

        val accentColor = when (node.type) {
            "fire" -> Color.parseColor("#F59E0B")
            "aim", "mouse_lock" -> Color.parseColor("#14B8A6")
            else -> Color.WHITE
        }

        // Translucent fill
        fillPaint.color = when (node.type) {
            "fire" -> Color.argb((node.opacity * 95).toInt(), 245, 158, 11)
            "aim", "mouse_lock" -> Color.argb((node.opacity * 80).toInt(), 20, 184, 166)
            else -> Color.argb((node.opacity * 170).toInt(), 15, 19, 26)
        }
        canvas.drawCircle(cx, cy, radius, fillPaint)

        // Outer stroke
        strokePaint.pathEffect = null
        strokePaint.color = accentColor
        canvas.drawCircle(cx, cy, radius, strokePaint)

        // Inner joystick / crosshair detail
        if (node.type == "joystick") {
            strokePaint.color = Color.argb(120, 255, 255, 255)
            canvas.drawCircle(cx, cy, radius * 0.45f, strokePaint)
        } else if (node.type == "mouse_lock") {
            canvas.drawLine(cx - 10f * density, cy, cx + 10f * density, cy, strokePaint)
            canvas.drawLine(cx, cy - 10f * density, cx, cy + 10f * density, strokePaint)
        }

        // Key / label text
        textPaint.textSize = max(10f, min(14f, node.sizeDp * 0.2f)) * density
        val badge = when (node.type) {
            "joystick" -> "WASD"
            "dpad" -> "DPAD"
            "fire" -> "LMB"
            "aim" -> "RMB"
            "mouse_lock" -> "LOCK"
            else -> node.keyCode.removePrefix("Key").take(4).uppercase()
        }
        canvas.drawText(badge, cx, cy + textPaint.textSize * 0.35f, textPaint)

        // Edit Mode dashed outline & bottom-right resize handle
        if (editable) {
            strokePaint.color = Color.parseColor("#F59E0B")
            strokePaint.pathEffect = dashEffect
            canvas.drawRect(2f * density, 2f * density, width - 2f * density, height - 2f * density, strokePaint)

            val hr = 11f * density
            canvas.drawCircle(width - hr, height - hr, hr * 0.8f, handlePaint)
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (!editable) return false

        val parentView = parent as? View ?: return false
        val lp = layoutParams as FrameLayout.LayoutParams
        val handleHitSize = 30f * density

        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                startRawX = event.rawX
                startRawY = event.rawY
                startMarginX = lp.leftMargin
                startMarginY = lp.topMargin
                startSizePx = width
                dragMode = if (event.x >= width - handleHitSize && event.y >= height - handleHitSize) {
                    2 // resize corner
                } else {
                    1 // move node
                }
                return true
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = (event.rawX - startRawX).toInt()
                val dy = (event.rawY - startRawY).toInt()
                if (dragMode == 1) {
                    lp.leftMargin = max(0, min(parentView.width - width, startMarginX + dx))
                    lp.topMargin = max(0, min(parentView.height - height, startMarginY + dy))
                    layoutParams = lp
                } else if (dragMode == 2) {
                    val delta = max(dx, dy)
                    val minPx = (40f * density).toInt()
                    val maxPx = (200f * density).toInt()
                    val nextSize = max(minPx, min(maxPx, startSizePx + delta))
                    lp.width = nextSize
                    lp.height = nextSize
                    layoutParams = lp
                    node.sizeDp = nextSize / density
                }
                return true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                if (dragMode == 1 && kotlin.math.abs(event.rawX - startRawX) < 6f && kotlin.math.abs(event.rawY - startRawY) < 6f) {
                    onNodeLongPress(node)
                }
                val centerX = lp.leftMargin + lp.width / 2f
                val centerY = lp.topMargin + lp.height / 2f
                node.x = ((centerX / max(1, parentView.width)) * 100f).coerceIn(4f, 96f)
                node.y = ((centerY / max(1, parentView.height)) * 100f).coerceIn(6f, 94f)
                dragMode = 0
                onNodeChanged(node)
                return true
            }
        }
        return super.onTouchEvent(event)
    }
}
