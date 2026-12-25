package com.devil.ruqaiya.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat

@Composable
fun PermissionsSettingsScreen(onBack: () -> Unit = {}) {
    val ctx = LocalContext.current
    var refresh by remember { mutableStateOf(0) }
    val micPerm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { refresh++ }
    val notifPerm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { refresh++ }
    val glass = Color.White.copy(0.12f)
    // refresh change hole abar check hobe
    val hasMic = remember(refresh) { ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED }
    val hasNotif = remember(refresh) { ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED }
    val hasOverlay = remember(refresh) { Settings.canDrawOverlays(ctx) }
    val hasAccessibility = remember(refresh) { try { val e = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""; e.contains("RuqaiyaAccessibilityService") } catch (ex: Exception) { false } }
    val hasUsage = remember(refresh) { try { val appOps = ctx.getSystemService(android.content.Context.APP_OPS_SERVICE) as android.app.AppOpsManager; appOps.checkOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), ctx.packageName) == android.app.AppOpsManager.MODE_ALLOWED } catch (e: Exception) { false } }

    Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFF070B1E), Color(0xFF1A0B2E))))) {
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (hasAccessibility) Color(0xFF00E676).copy(0.2f) else Color(0xFFFF5252).copy(0.2f)).clickable { ctx.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(if (hasAccessibility) "Accessibility - ON" else "Accessibility - OFF - Tap kore ON koro", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    }

        LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.clip(RoundedCornerShape(12.dp)).background(Color.White.copy(0.15f)).clickable { onBack() }.padding(horizontal = 14.dp, vertical = 10.dp)) { Text("← Back", color = Color.White, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.width(12.dp))
                    Text("Permissions", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(6.dp))
                Text("Mic / Bubble na cholle ekhan theke sob ON koro.", color = Color.White.copy(0.6f), fontSize = 12.sp)
            }
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    // Mic
                    PermRow("♿ Accessibility - Ruqaiya", "Voice diye phone control er jonno MUST", android.provider.Settings.Secure.getString(ctx.contentResolver, android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)?.contains(ctx.packageName)==true) { ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)) }
                    PermRow("🎤 Mic - RECORD_AUDIO", "Mic on korar jonno MUST", hasMic) { micPerm.launch(Manifest.permission.RECORD_AUDIO) }
                    PermRow("🔔 Notification", "Bubble + Wake Word er jonno", hasNotif) { notifPerm.launch(Manifest.permission.POST_NOTIFICATIONS) }
                    PermRow("🫧 Floating Bubble - Overlay", "Screen er upor Bubble er jonno", hasOverlay) {
                        ctx.startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + ctx.packageName)).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) })
                        refresh++
                    }
                    PermRow("📊 Usage Access", "App usage / Auto-start er jonno", hasUsage) {
                        ctx.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) })
                        refresh++
                    }
                    // Sob ek sathe
                    Spacer(Modifier.height(12.dp))
                    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color(0xFF00E5FF)).clickable { micPerm.launch(Manifest.permission.RECORD_AUDIO); notifPerm.launch(Manifest.permission.POST_NOTIFICATIONS); refresh++ }.padding(14.dp), contentAlignment = Alignment.Center) {
                        Text("✅ Sob Permission Check Koro", color = Color.Black, fontWeight = FontWeight.Bold)
                    }
                    if (hasMic && hasOverlay) { Spacer(Modifier.height(10.dp)); Text("✅ Mic + Bubble Ready - Ebar Home e giye Mic / Bubble ON koro", color = Color(0xFF00E5A8), fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                    else { Spacer(Modifier.height(10.dp)); Text("⚠️ Lal gulo ON na korle Mic / Bubble cholbe na", color = Color(0xFFFF5252), fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                }
            }
        }
    }
}

@Composable
private fun PermRow(title: String, sub: String, granted: Boolean, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            Text(sub, color = Color.White.copy(0.5f), fontSize = 11.sp)
            Text(if (granted) "✅ ON" else "❌ OFF", color = if (granted) Color(0xFF00E5A8) else Color(0xFFFF5252), fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }
        Box(Modifier.clip(RoundedCornerShape(10.dp)).background(if (granted) Color(0xFF00E5A8).copy(0.2f) else Color(0xFF00E5FF)).clickable { onClick() }.padding(horizontal = 14.dp, vertical = 10.dp)) {
            Text(if (granted) "Done" else "Allow", color = if (granted) Color(0xFF00E5A8) else Color.Black, fontSize = 13.sp, fontWeight = FontWeight.Bold)
        }
    }
}
