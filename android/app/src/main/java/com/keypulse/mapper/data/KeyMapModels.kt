package com.keypulse.mapper.data

import java.util.UUID

data class DirectionKeys(
    var up: String = "KeyW",
    var down: String = "KeyS",
    var left: String = "KeyA",
    var right: String = "KeyD"
)

data class KeyMapNode(
    val id: String = "node_${UUID.randomUUID().toString().take(8)}",
    val type: String, // "button", "joystick", "dpad", "mouse_lock", "fire", "aim"
    var label: String,
    var keyCode: String,
    var directionKeys: DirectionKeys? = null,
    var x: Float = 50f,         // Normalized percentage 0..100
    var y: Float = 50f,         // Normalized percentage 0..100
    var sizeDp: Float = 60f,    // Freely resizable diameter/side in dp
    var opacity: Float = 0.88f,
    var mode: String = "tap",   // "tap", "hold", "toggle", "rapid"
    var sensitivity: Float = 1.2f
) {
    companion object {
        fun createDefault(type: String): KeyMapNode = when (type) {
            "joystick" -> KeyMapNode(
                type = "joystick",
                label = "Move",
                keyCode = "WASD",
                directionKeys = DirectionKeys("KeyW", "KeyS", "KeyA", "KeyD"),
                x = 18f,
                y = 72f,
                sizeDp = 128f,
                mode = "hold"
            )
            "dpad" -> KeyMapNode(
                type = "dpad",
                label = "D-Pad",
                keyCode = "Arrows",
                directionKeys = DirectionKeys("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"),
                x = 22f,
                y = 50f,
                sizeDp = 112f,
                mode = "hold"
            )
            "mouse_lock" -> KeyMapNode(
                type = "mouse_lock",
                label = "Look",
                keyCode = "Backquote",
                x = 65f,
                y = 44f,
                sizeDp = 72f,
                mode = "toggle",
                sensitivity = 1.3f
            )
            "fire" -> KeyMapNode(
                type = "fire",
                label = "Fire",
                keyCode = "MouseLeft",
                x = 84f,
                y = 66f,
                sizeDp = 76f,
                mode = "hold"
            )
            "aim" -> KeyMapNode(
                type = "aim",
                label = "Aim",
                keyCode = "MouseRight",
                x = 86f,
                y = 42f,
                sizeDp = 62f,
                mode = "hold"
            )
            else -> KeyMapNode(
                type = "button",
                label = "Key",
                keyCode = "Space",
                x = 50f,
                y = 50f,
                sizeDp = 56f,
                mode = "tap"
            )
        }
    }
}

data class OrientationLayouts(
    var landscape: MutableList<KeyMapNode> = mutableListOf(),
    var portrait: MutableList<KeyMapNode> = mutableListOf()
)

data class GameProfile(
    val id: String = "prof_${UUID.randomUUID().toString().take(8)}",
    var name: String,
    var packageName: String,
    var layouts: OrientationLayouts = OrientationLayouts(),
    var updatedAt: Long = System.currentTimeMillis()
) {
    fun nodesFor(orientation: String): MutableList<KeyMapNode> =
        if (orientation == "portrait") layouts.portrait else layouts.landscape
}
