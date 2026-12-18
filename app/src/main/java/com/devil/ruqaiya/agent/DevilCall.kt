package com.devil.ruqaiya.agent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
import android.telecom.TelecomManager
import com.devil.ruqaiya.service.RuqaiyaAccessibilityService
import java.net.URLEncoder
object DevilCall {
  fun findNumber(ctx: Context, name: String): String? {
    val q = "%${name.trim()}%"
    ctx.contentResolver.query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME), "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} LIKE ?", arrayOf(q), null)?.use { c ->
      if (c.moveToFirst()) return c.getString(0)
    }
    return null
  }
  fun normalCall(ctx: Context, num: String): Boolean { try { ctx.startActivity(Intent(Intent.ACTION_CALL, Uri.parse("tel:$num")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true } catch(e: Exception){ return false } }
  fun waNum(num: String): String { var n = num.replace(Regex("[^0-9]"), ""); if (n.startsWith("01")) n = "88" + n; return n }
  fun whatsappChat(ctx: Context, num: String, msg: String = ""): Boolean { try { val t = if (msg.isBlank()) "" else "?text=" + URLEncoder.encode(msg, "UTF-8"); ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/${waNum(num)}$t")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true } catch(e: Exception){ return false } }
  fun whatsappCall(ctx: Context, num: String, video: Boolean = false): Boolean {
    if (!whatsappChat(ctx, num)) return false
    RuqaiyaAccessibilityService.instance?.tapWhatsAppCall(video)
    return true
  }
  fun answerCall(ctx: Context): Boolean = try { (ctx.getSystemService(Context.TELECOM_SERVICE) as TelecomManager).acceptRingingCall(); true } catch(e: Exception){ false }
  fun rejectCall(ctx: Context): Boolean = try { @Suppress("DEPRECATION") (ctx.getSystemService(Context.TELECOM_SERVICE) as TelecomManager).endCall() } catch(e: Exception){ false }
  fun extractName(t: String): String {
    var n = t.lowercase()
    listOf("whatsapp","whats app","video","voice","message","chat","call","koro","dao","lagao","kor","ke","phone","kotha","please","ekta","ta","e","te").forEach { n = n.replace(Regex("\\b$it\\b"), " ") }
    return n.replace(Regex("[^a-zA-Z\\u0980-\\u09E5 ]"), " ").replace(Regex("\\s+"), " ").trim()
  }
  fun tryCall(ctx: Context, text: String): String? {
    val lower = text.lowercase()
    if (lower.contains("reject") || lower.contains("kete dao") || lower.contains("call kat")) return if (rejectCall(ctx)) "Call kete dilam Boss." else "Boss, call kata gelo na, Phone permission dao."
    if (lower.contains("call tulo") || lower.contains("call tula") || lower.contains("call dhoro") || lower.contains("call dhor") || lower.contains("receive koro") || lower.contains("answer koro")) return if (answerCall(ctx)) "Call tulam Boss." else "Boss, call tula gelo na, Phone permission dao."
    val isWa = lower.contains("whatsapp") || lower.contains("whats app")
    val isCall = lower.contains("call") || lower.contains("phone") || lower.contains("lagao")
    if (!isCall && !isWa) return null
    var msg = ""
    var namePart = text
    val m = Regex("(?i)\\b(bolo|likho|message dao|pathao)\\b\\s+(.+)$").find(text)
    if (isWa && m != null) { msg = m.groupValues[2].trim(); namePart = text.substring(0, m.range.first) }
    val digits = namePart.filter { it.isDigit() || it == '+' }
    val name = extractName(namePart)
    val num = if (digits.count { it.isDigit() } >= 7) digits else if (name.isEmpty()) return "Bujhlam na Boss, kar naam bolba?" else findNumber(ctx, name) ?: return "Boss, $name naam e contact pelam na."
    val who = if (name.isEmpty()) num else name
    return when {
      isWa && msg.isNotEmpty() -> if (whatsappChat(ctx, num, msg)) "Hoise Boss, $who er chat e likhe dilam, Send ta tumi chapo." else "Boss, WhatsApp khola gelo na."
      isWa && isCall -> { val v = lower.contains("video"); if (whatsappCall(ctx, num, v)) "Hoise Boss, $who ke WhatsApp ${if (v) "video" else "voice"} call lagacchi." else "Boss, WhatsApp khola gelo na." }
      isWa -> if (whatsappChat(ctx, num)) "Hoise Boss, $who er WhatsApp chat khullam." else "Boss, WhatsApp khola gelo na."
      else -> if (normalCall(ctx, num)) "Hoise Boss, $who ke call lagacchi." else "Boss, call lagano gelo na, permission dao."
    }
  }
}
