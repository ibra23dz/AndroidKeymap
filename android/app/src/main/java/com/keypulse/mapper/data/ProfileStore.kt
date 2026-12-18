package com.keypulse.mapper.data

import android.content.Context
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

class ProfileStore(context: Context) {

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val gson = Gson()

    fun getAllProfiles(): MutableList<GameProfile> {
        val raw = prefs.getString(KEY_PROFILES, null) ?: return createDefaultProfiles()
        return try {
            val type = object : TypeToken<MutableList<GameProfile>>() {}.type
            val list: MutableList<GameProfile>? = gson.fromJson(raw, type)
            if (list.isNullOrEmpty()) createDefaultProfiles() else list
        } catch (_: Exception) {
            createDefaultProfiles()
        }
    }

    fun saveAllProfiles(profiles: List<GameProfile>) {
        prefs.edit().putString(KEY_PROFILES, gson.toJson(profiles)).apply()
    }

    fun getActiveProfileId(): String {
        val saved = prefs.getString(KEY_ACTIVE_PROFILE, null)
        val all = getAllProfiles()
        return if (saved != null && all.any { it.id == saved }) saved else all.first().id
    }

    fun setActiveProfileId(id: String) {
        prefs.edit().putString(KEY_ACTIVE_PROFILE, id).apply()
    }

    fun getActiveProfile(): GameProfile {
        val all = getAllProfiles()
        val activeId = getActiveProfileId()
        return all.firstOrNull { it.id == activeId } ?: all.first()
    }

    fun findByPackage(packageName: String): GameProfile? =
        getAllProfiles().firstOrNull { it.packageName == packageName }

    fun saveProfile(updated: GameProfile) {
        val all = getAllProfiles()
        val index = all.indexOfFirst { it.id == updated.id }
        updated.updatedAt = System.currentTimeMillis()
        if (index >= 0) {
            all[index] = updated
        } else {
            all.add(0, updated)
        }
        saveAllProfiles(all)
    }

    fun deleteProfile(id: String) {
        val all = getAllProfiles()
        if (all.size <= 1) return
        all.removeAll { it.id == id }
        saveAllProfiles(all)
        if (getActiveProfileId() == id) {
            setActiveProfileId(all.first().id)
        }
    }

    private fun createDefaultProfiles(): MutableList<GameProfile> {
        val fps = GameProfile(
            id = "prof_default_fps",
            name = "Default FPS",
            packageName = "default.fps",
            layouts = OrientationLayouts(
                landscape = mutableListOf(
                    KeyMapNode.createDefault("joystick"),
                    KeyMapNode.createDefault("mouse_lock"),
                    KeyMapNode.createDefault("fire"),
                    KeyMapNode.createDefault("aim"),
                    KeyMapNode(type = "button", label = "Jump", keyCode = "Space", x = 92f, y = 82f, sizeDp = 54f),
                    KeyMapNode(type = "button", label = "Reload", keyCode = "KeyR", x = 74f, y = 78f, sizeDp = 50f)
                ),
                portrait = mutableListOf(
                    KeyMapNode.createDefault("joystick").apply { x = 24f; y = 82f; sizeDp = 108f },
                    KeyMapNode.createDefault("fire").apply { x = 78f; y = 78f; sizeDp = 68f },
                    KeyMapNode.createDefault("aim").apply { x = 80f; y = 62f; sizeDp = 54f }
                )
            )
        )
        val list = mutableListOf(fps)
        saveAllProfiles(list)
        setActiveProfileId(fps.id)
        return list
    }

    companion object {
        private const val PREFS_NAME = "keypulse_store"
        private const val KEY_PROFILES = "profiles_json"
        private const val KEY_ACTIVE_PROFILE = "active_profile_id"
    }
}
