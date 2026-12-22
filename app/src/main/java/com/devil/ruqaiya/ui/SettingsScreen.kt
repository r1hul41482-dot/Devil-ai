package com.devil.ruqaiya.ui

import androidx.compose.runtime.Composable
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

// Asol Settings tab - ekhon Chat-style Glass UI ke dake
@Composable
fun SettingsScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot
) {
    SettingsUiClean(onLogout = {})
}
