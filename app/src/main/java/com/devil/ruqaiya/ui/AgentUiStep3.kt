package com.devil.ruqaiya.ui

import androidx.compose.runtime.Composable
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

// Asol Agents tab - ekhon Chat-style Glass UI ke dake
@Composable
fun AgentUiStep3(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    initialAgentId: Int,
    onNavigateChat: () -> Unit,
    onOpenDevilStudio: () -> Unit = {}
) {
    AgentsUiClean(onChatWithAgent = { name -> if (name == "Devil Studio") onOpenDevilStudio() else onNavigateChat() })
}
