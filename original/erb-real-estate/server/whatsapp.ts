/**
 * WhatsApp notification helper
 * 
 * This module handles sending WhatsApp notifications for calculator submissions.
 * Currently uses a placeholder implementation that will need to be connected to
 * a WhatsApp Business API provider (e.g., Twilio, MessageBird, or direct WhatsApp Business API).
 * 
 * To implement:
 * 1. Sign up for WhatsApp Business API through a provider
 * 2. Add the API credentials to environment variables
 * 3. Implement the actual API call in sendWhatsAppNotification function
 */

interface WhatsAppMessage {
  to: string; // Phone number with country code (e.g., "966512345678")
  message: string;
}

interface CalculatorSubmissionData {
  name: string;
  phone: string;
  salary: number;
  financingAmount: number;
  financingDuration: number;
  monthlyPayment: number;
  totalInterest: number;
  totalCost: number;
}

/**
 * Send WhatsApp notification to owner about new calculator submission
 */
export async function notifyOwnerAboutSubmission(data: CalculatorSubmissionData): Promise<boolean> {
  // TODO: Get owner's WhatsApp number from environment variable
  const ownerPhone = process.env.OWNER_WHATSAPP_NUMBER || "966500000000";
  
  const message = `
🏠 *طلب تمويل عقاري جديد*

📋 *بيانات العميل:*
• الاسم: ${data.name}
• الجوال: ${data.phone}
• الراتب: ${data.salary.toLocaleString('ar-SA')} ريال

💰 *تفاصيل التمويل:*
• مبلغ التمويل: ${data.financingAmount.toLocaleString('ar-SA')} ريال
• المدة: ${data.financingDuration} سنة
• القسط الشهري: ${data.monthlyPayment.toLocaleString('ar-SA')} ريال
• إجمالي الفائدة: ${data.totalInterest.toLocaleString('ar-SA')} ريال

✅ يرجى التواصل مع العميل في أقرب وقت
  `.trim();

  return await sendWhatsAppNotification({
    to: ownerPhone,
    message,
  });
}

/**
 * Send WhatsApp confirmation to customer
 */
export async function sendCustomerConfirmation(data: CalculatorSubmissionData): Promise<boolean> {
  // Convert Saudi phone from 05xxxxxxxx to 966xxxxxxxx
  const internationalPhone = data.phone.replace(/^0/, '966');
  
  const message = `
مرحباً ${data.name} 👋

شكراً لاستخدامك حاسبة التمويل العقاري من *إسكان الرؤية البيضاء*

📊 *ملخص طلبك:*
• مبلغ التمويل: ${data.financingAmount.toLocaleString('ar-SA')} ريال
• المدة: ${data.financingDuration} سنة
• القسط الشهري المتوقع: *${data.monthlyPayment.toLocaleString('ar-SA')} ريال*

سيتواصل معك أحد خبرائنا قريباً لمساعدتك في الحصول على أفضل عروض التمويل 🏡

*إسكان الرؤية البيضاء العقارية*
شريكك الموثوق في التسويق العقاري
  `.trim();

  return await sendWhatsAppNotification({
    to: internationalPhone,
    message,
  });
}

/**
 * Core function to send WhatsApp message
 * 
 * IMPLEMENTATION NEEDED:
 * This is a placeholder that logs the message.
 * Replace with actual WhatsApp Business API integration.
 * 
 * Popular providers:
 * - Twilio: https://www.twilio.com/whatsapp
 * - MessageBird: https://www.messagebird.com/whatsapp
 * - Direct WhatsApp Business API: https://developers.facebook.com/docs/whatsapp
 */
async function sendWhatsAppNotification(data: WhatsAppMessage): Promise<boolean> {
  try {
    // Log the message for now
    console.log('[WhatsApp] Would send message to:', data.to);
    console.log('[WhatsApp] Message:', data.message);
    
    // TODO: Implement actual WhatsApp API call here
    // Example with Twilio:
    // const accountSid = process.env.TWILIO_ACCOUNT_SID;
    // const authToken = process.env.TWILIO_AUTH_TOKEN;
    // const client = require('twilio')(accountSid, authToken);
    // 
    // await client.messages.create({
    //   from: 'whatsapp:+14155238886', // Twilio WhatsApp number
    //   to: `whatsapp:+${data.to}`,
    //   body: data.message
    // });

    // For now, return true to indicate "success"
    return true;
  } catch (error) {
    console.error('[WhatsApp] Failed to send notification:', error);
    return false;
  }
}

/**
 * Format phone number for WhatsApp (international format)
 */
export function formatPhoneForWhatsApp(saudiPhone: string): string {
  // Remove any spaces or special characters
  const cleaned = saudiPhone.replace(/\D/g, '');
  
  // Convert 05xxxxxxxx to 9665xxxxxxxx
  if (cleaned.startsWith('05')) {
    return '966' + cleaned.substring(1);
  }
  
  // If already starts with 966, return as is
  if (cleaned.startsWith('966')) {
    return cleaned;
  }
  
  // Default: assume it's a Saudi number without country code
  return '966' + cleaned;
}
