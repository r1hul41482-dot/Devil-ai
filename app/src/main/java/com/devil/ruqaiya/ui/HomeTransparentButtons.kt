
package com.devil.ruqaiya.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.devil.ruqaiya.R

@Composable
fun HomeTransparentScreen(
    onSearchClick: () -> Unit,
    onAssistantClick: () -> Unit,
    onAgentClick: () -> Unit,
    onVoice: () -> Unit,
    onChat: () -> Unit,
    onTasks: () -> Unit,
    onSettings: () -> Unit
) {
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val H = maxHeight
        val W = maxWidth
        Image(
            painter = painterResource(id = R.drawable.ruqaiya_bg),
            contentDescription = null,
            modifier = Modifier.fillMaxSize(),
            contentScale = ContentScale.Crop
        )
        // Hero - Ask Ruqaiya button er upor click
        Box(Modifier.offset(y = H * 0.30f, x = W * 0.06f).width(W * 0.45f).height(H * 0.06f).clickable { onSearchClick() })
        // Search bar - pic er search er upor, 42% theke 49%
        Box(Modifier.offset(y = H * 0.42f).fillMaxWidth().height(H * 0.07f).clickable { onSearchClick() })
        // Assistant - 51% theke 67%, bam dik
        // Agent - 51% theke 67%, dan dik
        Row(Modifier.offset(y = H * 0.51f).fillMaxWidth().height(H * 0.16f)) {
            Box(Modifier.weight(1f).fillMaxHeight().clickable { onAssistantClick() })
            Box(Modifier.weight(1f).fillMaxHeight().clickable { onAgentClick() })
        }
        // Voice Chat Tasks Settings - 69% theke 78%
        Row(Modifier.offset(y = H * 0.69f).fillMaxWidth().height(H * 0.09f)) {
            Box(Modifier.weight(1f).fillMaxHeight().clickable { onVoice() })
            Box(Modifier.weight(1f).fillMaxHeight().clickable { onChat() })
            Box(Modifier.weight(1f).fillMaxHeight().clickable { onTasks() })
            Box(Modifier.weight(1f).fillMaxHeight().clickable { onSettings() })
        }
    }
}
