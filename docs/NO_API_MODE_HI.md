# Ultra AI Team Manager — बिना API के इस्तेमाल करने का तरीका

यह मोड बिना API key और बिना AI integration के काम करता है। इसमें Manager आपका काम व्यवस्थित करता है और आप AI chat में prompt खुद भेजते हैं।

## पहले चार अकाउंट सेट करें

1. Manager में **AI Workers** खोलें।
2. **Set up next account** दबाएँ।
3. Worker का नाम रखें: Planner, Developer, Reviewer या Finisher।
4. Provider चुनें और उस अकाउंट का HTTPS chat URL डालें।
5. **Sign-in context** में वह ऐप/ब्राउज़र चुनें जहाँ आपने उस अकाउंट में लॉगिन किया है।
6. चारों slots के लिए दोहराएँ।

**महत्वपूर्ण:** केवल चार slots बनाने से चार अलग लॉगिन नहीं बनते। हर अकाउंट को अलग समर्थित app/browser context में पहले से लॉगिन करना होगा। Chrome के अलग tabs सामान्यतः एक ही login session साझा करते हैं। Manager Android को मजबूर नहीं कर सकता कि वह किसी खास app या account में ही खोले। हर slot को अलग-अलग खोलकर खुद जाँचें।


### Provider sign-in links

Open the matching official service, sign in there, and then return to the worker form:

- Claude: https://claude.ai/new
- ChatGPT: https://chatgpt.com/
- Gemini: https://gemini.google.com/app
- Microsoft Copilot: https://copilot.microsoft.com/

After login, open a new chat and copy that chat page's HTTPS URL into the worker's **Chat URL** field. The provider link is only for signing in; the saved Chat URL is what the Manager opens later. Never enter your password or OTP in the Manager.

**Example four-slot setup:** Slot 1 = Claude account 1 in Claude app; Slot 2 = ChatGPT account 1 in Chrome; Slot 3 = Gemini account 1 in Firefox; Slot 4 = Claude account 2 in Brave. You can choose different providers or accounts. The browser/app contexts must actually hold the intended logins. If two slots use the same browser session, both may open the same signed-in account.

## काम को एक AI से दूसरे AI तक भेजें

1. **Tasks** में नया task बनाएँ। काम, अपेक्षित परिणाम और जिम्मेदार worker लिखें।
2. Task के handover arrow को दबाएँ।
3. अगले AI के लिए जरूरी Project Memory notes चुनें।
4. तैयार prompt को copy करें।
5. **AI Workers** में सही worker का chat खोलें और prompt paste करें।
6. AI का जवाब आने पर उसे कॉपी करें।
7. **Handover History** में उस handover के **Save AI response** विकल्प से जवाब/सारांश सेव करें।
8. अगले worker के लिए नया handover बनाएँ। पिछला जवाब और जरूरी files खुद attach करें।

इससे एक-एक करके Planner → Developer → Reviewer → Finisher जैसा workflow चलाया जा सकता है। AI chats आपस में सीधे बात नहीं करतीं; हर handover में आप prompt और जवाब manually ले जाते हैं।

## Files और backup

- File Cabinet में files रखने से वे अपने आप AI को नहीं भेजी जातीं। Receiving AI chat में जरूरी files attach करें।
- Project data और worker profiles का JSON backup नियमित export करें।
- API keys, passwords और OTP को Project Memory या notes में न रखें।
- Local data उसी browser/device में रहता है। दूसरे device पर ले जाने के लिए backup/restore या अलग से configured cloud sync चाहिए।

## क्या बिना API के नहीं होगा?

- AI अपने आप जवाब नहीं देगा।
- चार AI chats parallel/background में नहीं चलेंगी।
- Manager private chat history नहीं पढ़ेगा।
- Account login या switching automate नहीं होगी।
- AI provider की usage limits या free-plan restrictions bypass नहीं होंगी।

यह सीमा जानबूझकर रखी गई है। बिना API के सुरक्षित और व्यावहारिक तरीका manual copy/paste handover है।
