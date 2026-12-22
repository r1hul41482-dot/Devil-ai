package com.devil.ruqaiya.ui

import androidx.compose.runtime.Composable
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

@Composable
fun AgentsScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    initialAgentId: Int,
    onNavigateChat: () -> Unit,
    onOpenDevilStudio: () -> Unit = {}
) {
    AgentsUiClean(onChatWithAgent = { name -> if (name == "Devil Studio") onOpenDevilStudio() else onNavigateChat() })
}
