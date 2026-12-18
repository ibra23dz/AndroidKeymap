package com.keypulse.mapper

import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import com.keypulse.mapper.data.GameProfile
import com.keypulse.mapper.data.ProfileStore
import com.keypulse.mapper.input.NoRootInputService
import com.keypulse.mapper.overlay.OverlayBarService

class MainActivity : AppCompatActivity() {

    private lateinit var store: ProfileStore
    private lateinit var tvOverlayStatus: TextView
    private lateinit var tvAccessibilityStatus: TextView
    private lateinit var spinnerProfiles: Spinner
    private var profiles: MutableList<GameProfile> = mutableListOf()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        store = ProfileStore(this)
        tvOverlayStatus = findViewById(R.id.tvOverlayStatus)
        tvAccessibilityStatus = findViewById(R.id.tvAccessibilityStatus)
        spinnerProfiles = findViewById(R.id.spinnerProfiles)

        findViewById<Button>(R.id.btnGrantOverlay).setOnClickListener {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$packageName")
            )
            startActivity(intent)
        }

        findViewById<Button>(R.id.btnOpenAccessibility).setOnClickListener {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        }

        findViewById<Button>(R.id.btnNewProfile).setOnClickListener {
            showCreateProfileDialog()
        }

        findViewById<Button>(R.id.btnDeleteProfile).setOnClickListener {
            val selected = profiles.getOrNull(spinnerProfiles.selectedItemPosition) ?: return@setOnClickListener
            store.deleteProfile(selected.id)
            refreshProfiles()
        }

        findViewById<Button>(R.id.btnStartOverlay).setOnClickListener {
            if (!Settings.canDrawOverlays(this)) {
                Toast.makeText(this, "Grant Display Over Other Apps permission first.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            val intent = Intent(this, OverlayBarService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent)
            } else {
                startService(intent)
            }
            Toast.makeText(this, "Overlay started. Swipe from the left edge inside any game.", Toast.LENGTH_LONG).show()
        }

        findViewById<Button>(R.id.btnStopOverlay).setOnClickListener {
            stopService(Intent(this, OverlayBarService::class.java))
        }

        refreshProfiles()
    }

    override fun onResume() {
        super.onResume()
        updatePermissionStatus()
        refreshProfiles()
    }

    private fun updatePermissionStatus() {
        val overlayOk = Settings.canDrawOverlays(this)
        tvOverlayStatus.text = if (overlayOk) "Display Over Other Apps: Granted" else "Display Over Other Apps: Required"
        tvOverlayStatus.setTextColor(getColor(if (overlayOk) R.color.kp_teal else R.color.kp_amber))

        val a11yOk = NoRootInputService.instance != null
        tvAccessibilityStatus.text = if (a11yOk) "Accessibility Input Service: Active" else "Accessibility Input Service: Off"
        tvAccessibilityStatus.setTextColor(getColor(if (a11yOk) R.color.kp_teal else R.color.kp_amber))
    }

    private fun refreshProfiles() {
        profiles = store.getAllProfiles()
        val adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            profiles.map { "${it.name} (${it.packageName})" }
        )
        spinnerProfiles.adapter = adapter

        val activeIndex = profiles.indexOfFirst { it.id == store.getActiveProfileId() }.coerceAtLeast(0)
        spinnerProfiles.setSelection(activeIndex)
        spinnerProfiles.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                profiles.getOrNull(position)?.let { store.setActiveProfileId(it.id) }
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
    }

    private fun showCreateProfileDialog() {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 24, 48, 12)
        }
        val nameInput = EditText(this).apply { hint = "Game Name (e.g. Call of Duty Mobile)" }
        val pkgInput = EditText(this).apply { hint = "Package (e.g. com.activision.codm)" }
        layout.addView(nameInput)
        layout.addView(pkgInput)

        AlertDialog.Builder(this)
            .setTitle("New Game Profile")
            .setView(layout)
            .setPositiveButton("Create") { _, _ ->
                val name = nameInput.text.toString().trim()
                if (name.isNotEmpty()) {
                    val pkg = pkgInput.text.toString().trim().ifEmpty {
                        "com.game.${name.lowercase().replace(Regex("[^a-z0-9]"), "")}"
                    }
                    val created = GameProfile(name = name, packageName = pkg)
                    store.saveProfile(created)
                    store.setActiveProfileId(created.id)
                    refreshProfiles()
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }
}
