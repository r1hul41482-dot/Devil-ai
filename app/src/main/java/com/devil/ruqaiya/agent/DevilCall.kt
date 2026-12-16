package com.devil.ruqaiya.agent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
object DevilCall {
  fun findNumber(ctx: Context, name: String): String? {
    val q = "%${name.trim()}%"
    ctx.contentResolver.query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME), "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} LIKE ?", arrayOf(q), null)?.use { c ->
      if (c.moveToFirst()) return c.getString(0)
    }
    return null
  }
  fun normalCall(ctx: Context, num: String): Boolean { try { ctx.startActivity(Intent(Intent.ACTION_CALL, Uri.parse("tel:$num")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true } catch(e: Exception){ return false } }
  fun whatsappCall(ctx: Context, num: String): Boolean { try { val n = num.replace(Regex("[^0-9+]"), "").removePrefix("+"); ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/$n")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true } catch(e: Exception){ return false } }
  fun whatsappChat(ctx: Context, num: String): Boolean { return whatsappCall(ctx, num) }
  fun extractName(t: String): String {
    var n = t.lowercase()
    listOf("whatsapp","whats app","call","koro","dao","lagao","kor","ke","phone","kotha","bolo","please","ekta","ta").forEach { n = n.replace(Regex("\\b$it\\b"), " ") }
    return n.replace(Regex("[^a-zA-Z\\u0980-\\u09E5 ]"), " ").replace(Regex("\\s+"), " ").trim()
  }
  fun tryCall(ctx: Context, text: String): String? {
    val lower = text.lowercase()
    val isCall = lower.contains("call") || lower.contains("phone") || lower.contains("lagao")
    val isWa = lower.contains("whatsapp") || lower.contains("whats app")
    if (!isCall && !isWa) return null
    val name = extractName(text)
    if (name.isEmpty()) return "Bujhlam na Boss, kar naam e call korbo?"
    val num = findNumber(ctx, name) ?: return "Boss, $name naam e contact pelam na."
    return if (isWa) { if (whatsappCall(ctx, num)) "Hoise Boss, $name ke WhatsApp e pathacchi." else "Boss, WhatsApp khola gelo na." }
    else { if (normalCall(ctx, num)) "Hoise Boss, $name ke call lagacchi." else "Boss, call lagano gelo na, permission dao." }
  }
}
