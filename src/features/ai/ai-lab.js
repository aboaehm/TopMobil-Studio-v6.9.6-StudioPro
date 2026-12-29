/* ---------- 17) AI Lab ---------- */
function generateAIPrompt(){
  const task=$('#aiTask').value,model=$('#aiModel').value,desc=$('#aiDesc').value.trim(),dur=+$('#aiDuration').value||3;
  if(!desc){toast('اكتب وصف النتيجة المطلوبة أولاً');return;}
  const p=State.project;const W=p.width*2,H=p.height*2,ratio=p.format;
  const modelName={chatgpt:'ChatGPT',claude:'Claude',gemini:'Gemini',midjourney:'Midjourney',sdxl:'Stable Diffusion / SDXL',generic:'نموذج عام'}[model]||model;
  const brand='الهوية البصرية الإلزامية (PrimoFi):\n- الكحلي الداكن #092B55 (أساسي)\n- الأزرق #087FBD (ثانوي)\n- السماوي/الفيروزي #26B5DC (تمييز وإضاءة)\n- الأزرق الفاتح #DFF3FC والأبيض #FFFFFF (خلفيات)\n- التدرجات مسموحة فقط بين هذه الألوان. ممنوع الأصفر/الأحمر/الأخضر أو أي لون خارج الهوية.\n- الشعار وصورة المودم أصول محمية: لا تُعد رسم الشعار ولا تخترع تفاصيل للمنتج.';
  const rules='ضوابط فنية إلزامية:\n- يعمل دون إنترنت: ممنوع أي مكتبة خارجية أو CDN أو خطوط ويب.\n- ممنوع eval وnew Function وfetch/XMLHttpRequest والوصول إلى ملفات المستخدم.\n- الأبعاد: '+ratio+' (اللوحة المنطقية '+p.width+'×'+p.height+'، والتصدير '+W+'×'+H+'). يجب أن يصمد التصميم على 4:5 و9:16.\n- الأداء: اجعل عدد العناصر/المؤثرات معقولاً لهاتف متوسط.\n- النصوص عربية سليمة إن وُجدت، دون نصوص عشوائية.\n- اجعل القيم قابلة للتعديل وواضحة.';
  const schema='مخطط عناصر PrimoFi v2 (استخدمه حرفياً):\n'+
    'الجذر: {"elements":[ ... ]}\n'+
    'الحقول المشتركة: type (text|shape|image|fx)، name، x، y، w، h (بوحدات '+p.width+'×'+p.height+')، rotation، opacity (0..1)، start (ث)، duration (ث) ضمن مدة المشروع '+p.duration+' ثانية،\n'+
    'motion: {"in":{"type":"none|fade|rise|drop|slideRight|slideLeft|zoomIn|zoomOut|pop|rotateIn|flipIn|blurIn","duration":0.6,"easing":"linear|easeIn|easeOut|easeInOut|backOut|elastic|bounce"},"out":{...نفس البنية}}\n'+
    'kf: [{"t":1.2,"dx":0,"dy":24,"scale":1,"rot":0,"opacity":1,"sx":1,"ease":"easeInOut"}]\n'+
    'text: {"type":"text","text":"...","fontFamily":"Tahoma, Arial, sans-serif","fontSize":40,"fontWeight":"bold","color":"#092B55","align":"center|right|left","direction":"rtl","letterSpacing":0,"lineHeight":1.25,"grad":{"on":false,"c1":"#092B55","c2":"#26B5DC","angle":45},"shadow":{"on":true,"color":"#092b5533","blur":14,"x":0,"y":6},"stroke":{"on":false,"color":"#092B55","width":2},"glow":{"on":true,"color":"#26B5DC","size":18},"blur":{"on":false,"amount":6}}\n'+
    'shape: {"type":"shape","shape":"rect|circle|line|triangle|pill","radius":18,"color":"#087FBD","lineWidth":6,...}\n'+
    'fx: {"type":"fx","fx":"waves|rays|particles|rings|signal|grid|smoke|glow|light","x":0,"y":0,"w":'+p.width+',"h":'+p.height+',"color":"#26B5DC","color2":"#087FBD","intensity":0.6,"speed":1,"count":26}\n'+
    'image: لا تولّد صوراً برمجياً؛ src يجب أن يكون data URL فقط (اتركه فارغاً ليضيفه المستخدم).';
  const importNote='\n\nطريقة الاستيراد داخل PrimoFi Creative Studio v2.1: انسخ الناتج والصقه في «مختبر AI» ثم اضغط «فحص وإضافة النتيجة»، أو استخدم زر «استيراد نتيجة».';
  const modelTail=(model==='midjourney'||model==='sdxl')
    ?'\n\nصيغة المخرجات: أخرج سطر Prompt إنجليزي واحداً جاهزاً للصق'+(model==='midjourney'?' مع Parameters مثل --ar '+ratio.replace(':',':')+' --style raw --v 6':' مع Negative prompt منفصل')+' دون شرح.'
    :'\n\nصيغة المخرجات: أعد الناتج داخل كتلة كود واحدة (```svg / ```json / ```css / ```js) دون أي شرح خارجها.';
  let out='';
  if(task==='svg'){
    out='أنت مصمم ومطور SVG محترف تعمل لصالح استوديو PrimoFi.\n\n'+
      'المطلوب: رسم متجهي SVG.\nالوصف: '+desc+'\nمدة الحركة المطلوبة: '+dur+' ثانية (إن وُجدت حركة داخل SVG فاستخدم SMIL أو CSS داخلي فقط دون سكربتات).\nالأبعاد: viewBox="0 0 '+W+' '+H+'" مع width/height مطابقين.\n\n'+
      brand+'\n\n'+rules+
      '\n\nقواعد SVG: كود SVG واحد كامل يبدأ بـ <svg ...> وينتهي بـ </svg>. استخدم gradients/filters داخل defs. ممنوع <script> أو event attributes أو روابط خارجية. لا تستخدم foreignObject. اجعل الأشكال قابلة للتلوين بسهولة.'+modelTail+importNote;
  }else if(task==='json'){
    out='أنت مطور قوالب JSON لاستوديو PrimoFi.\n\n'+
      'المطلوب: قالب تصميم JSON متوافق مع مخطط العناصر التالي.\nالوصف: '+desc+'\nالمدة: '+p.duration+' ثانية (أضف motion و kf عند الحاجة).\n\n'+
      brand+'\n\n'+rules+'\n\n'+schema+
      '\n\nمثال صالح للاسترشاد:\n{"elements":[{"type":"text","text":"عنوان","x":40,"y":80,"w":460,"h":80,"fontSize":48,"color":"#092B55","align":"center","direction":"rtl","start":0,"duration":5,"motion":{"in":{"type":"rise","duration":0.8,"easing":"backOut"}}},{"type":"fx","fx":"waves","x":0,"y":0,"w":'+p.width+',"h":'+p.height+',"color":"#26B5DC","intensity":0.5,"speed":1,"start":0,"duration":5}]}'+modelTail+importNote;
  }else if(task==='image'){
    out='أنت مدير فني ومصمم إعلانات. اكتب Prompt احترافي لتوليد صورة إعلانية لصالح PrimoFi.\n\n'+
      'الوصف: '+desc+'\nالنسبة: '+ratio+' (يفضل بدقة '+W+'×'+H+' أو أعلى).\n\n'+brand+
      '\n\nمواصفات الصورة: إضاءة استوديو ناعمة، تباين عالٍ، خلفية بألوان الهوية، مساحة سلبية للنصوص (إن طُلبت لاحقاً)، بدون نصوص مولدة عشوائية، بدون شعارات مزيفة. أخرج Prompt إنجليزي واحد للنموذج المختار ('+modelName+') + Negative prompt + إعدادات مقترحة (خطوات/CFG/نسبة).\n\nطريقة الاستيراد: ولّد الصورة ثم استخدم زر «استيراد نتيجة» في مختبر AI (PNG/WebP) وستُضاف كلوحة صورة قابلة للتحريك.'+(modelTail||'');
  }else if(task==='css'){
    out='أنت مطور واجهات أمامية ومتخصص CSS. صمم مؤثراً بصرياً CSS لصالح PrimoFi.\n\n'+
      'الوصف: '+desc+'\nالمدة: '+dur+' ثانية للحركة.\n\n'+brand+'\n\n'+rules+
      '\n\nقواعد CSS: استخدم متغيرات CSS ومعرّفاً فريداً للطبقة، واستخدم filter/box-shadow/gradients/keyframes فقط، مع @media (prefers-reduced-motion). لا @import ولا روابط خارجية.\n\nملاحظة صريحة: استوديو PrimoFi v2 يحفظ ناتج CSS كمصدر مرجعي داخل المشروع ولا ينفذه تلقائياً لأسباب أمنية؛ لذلك أخرجه نظيفاً ومعلّقاً عليه بالعربية بخطوات تحويله إلى مؤثر Canvas إن أردت.'+modelTail+importNote;
  }else if(task==='js'){
    out='أنت مطور Motion Graphics متخصص في Web Animations API.\n\n'+
      'المطلوب: بيانات حركة (Keyframes) لعنصر PrimoFi، مع كود JavaScript مرجعي آمن.\nالوصف: '+desc+'\nالمدة: '+dur+' ثانية.\n\n'+brand+'\n\n'+rules+
      '\n\nالمخرجات المطلوبة بالترتيب:\n1) كائن JSON أولاً بهذا الشكل فقط: {"keyframes":[{"t":0,"dx":0,"dy":0,"scale":1,"rot":0,"opacity":1,"sx":1,"ease":"easeInOut"}, ...]} بحيث t بالثواني داخل مدة المشروع. (سيتم استيراده وربطه بالعنصر المحدد في الاستوديو.)\n2) ثم كتلة كود JavaScript مرجعية (```js) تستخدم requestAnimationFrame أو WAAPI فقط دون مكتبات، ودون eval، ودون أي وصول للشبكة أو ملفات المستخدم. لن ينفذها الاستوديو تلقائياً بل يحفظها كمصدر.\n\nطريقة الاستيراد: حدد العنصر في اللوحة، ثم ألصق الناتج في مختبر AI واضغط «فحص وإضافة النتيجة» — سيُستورد الجزء JSON كـ Keyframes ويُحفظ JS كمصدر مرجعي.'+modelTail;
  }else if(task==='reel'){
    out='أنت كاتب سيناريو إعلانات قصيرة ومخرج Reels.\n\n'+
      'المطلوب: سيناريو فيديو عمودي 9:16 بمدة '+dur+' ثانية لصالح PrimoFi.\nالوصف: '+desc+'\n\n'+brand+
      '\n\nالمطلوب في السيناريو: جدول زمني لكل مشهد (ثانية البداية/النهاية)، النص على الشاشة بالعربية، العناصر البصرية، الحركة/الانتقال، الصوت أو الموسيقى المقترحة، ونص CTA. استخدم المؤثرات المتاحة في الاستوديو بأسمائها: waves, rays, particles, rings, signal, grid, smoke, glow, light، وحركات الدخول: fade, rise, drop, slideRight, slideLeft, zoomIn, zoomOut, pop, rotateIn, flipIn, blurIn.\n\nأضف في النهاية كائن JSON مبسطاً لعناصر المشهد الأساسية وفق المخطط التالي (اختياري لكنه مفيد):\n'+schema+modelTail+importNote;
  }
  $('#aiPrompt').value=out;
  toast('تم توليد الطلب');
}

