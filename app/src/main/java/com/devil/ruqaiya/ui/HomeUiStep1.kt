package com.devil.ruqaiya.ui

import androidx.compose.runtime.Composable
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

// Home - Pic Background + Transparent Neon Buttons
@Composable
fun HomeUiStep1(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenSettings: () -> Unit,
    onOpenChat: () -> Unit,
    onOpenAgents: (Int) -> Unit,
    onOpenMicSheet: () -> Unit
) {
    HomeTransparentScreen(
        onSearchClick = { onOpenChat() },
        onAssistantClick = { onOpenChat() },
        onAgentClick = { onOpenAgents(1) },
        onVoice = { onOpenMicSheet() },
        onChat = { onOpenChat() },
        onTasks = { onOpenAgents(1) },
        onSettings = { onOpenSettings() }
    )
}
