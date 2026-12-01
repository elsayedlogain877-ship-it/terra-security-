import { useCallback, useEffect, useRef, useState } from "react";
import { store } from "./utils.js";

/**
 * Arabic support.
 *
 * The app is written in English, so switching language swaps the rendered text
 * for Arabic in place: every element whose whole text is a known phrase is
 * translated, and the English original is kept so switching back is lossless.
 * Numbers, IDs, camera codes and demo incident descriptions stay as written.
 */

const DICT = {
  /* ---------- navigation, app shell ---------- */
  Dashboard: "لوحة التحكم",
  Cameras: "الكاميرات",
  Map: "الخريطة",
  Emergency: "الطوارئ",
  History: "السجل",
  Contacts: "جهات الاتصال",
  Team: "الفريق",
  Inbox: "الإشعارات",
  "Site map": "خريطة الموقع",
  "Emergency Center": "مركز الطوارئ",
  "Incident History": "سجل الحوادث",
  "Emergency Contacts": "جهات اتصال الطوارئ",
  "Security Team": "فريق الأمن",
  Notifications: "الإشعارات",
  "Admin log in": "دخول الأدمن",
  Alerts: "التنبيهات",
  Account: "الحساب",
  armed: "مُفعّل",
  home: "منزلي",
  disarmed: "معطّل",
  "Switch to light mode": "التحويل للوضع الفاتح",
  "Switch to dark mode": "التحويل للوضع الداكن",

  /* ---------- shared ---------- */
  "Demo data": "بيانات تجريبية",
  Demo: "تجريبي",
  Refresh: "تحديث",
  "Refreshing…": "جاري التحديث…",
  Cancel: "إلغاء",
  Confirm: "تأكيد",
  Status: "الحالة",
  Camera: "الكاميرا",
  "Camera ID": "كود الكاميرا",
  Location: "الموقع",
  Zone: "المنطقة",
  Floor: "الطابق",
  "Date and time": "التاريخ والوقت",
  Type: "النوع",
  Severity: "الخطورة",
  Assigned: "المسؤول",
  "Assigned to": "مسند إلى",
  Unassigned: "غير مُعيّن",
  Unknown: "غير معروف",
  All: "الكل",
  "Clear filters": "مسح الفلاتر",
  "Clear all filters": "مسح كل الفلاتر",
  Close: "إغلاق",
  "No signal": "لا إشارة",
  "None received": "لم تُستلم",
  Offline: "غير متصلة",
  "Static snapshot": "لقطة ثابتة",
  "Refresh frame": "تحديث الصورة",
  FRESH: "حديثة",
  STALE: "قديمة",
  OFFLINE: "غير متصلة",
  "ACTIVE INCIDENT": "حادثة نشطة",
  "TAP TO INSPECT": "اضغط للفحص",

  /* ---------- camera / incident vocabulary ---------- */
  Fire: "حريق",
  Accident: "حادث",
  Intrusion: "تسلل",
  Violence: "عنف",
  "Suspicious Activity": "نشاط مريب",
  "Other Emergency": "طوارئ أخرى",
  Critical: "حرج",
  High: "عالٍ",
  Medium: "متوسط",
  Low: "منخفض",
  New: "جديد",
  Acknowledged: "تم الإقرار",
  "In Progress": "قيد المعالجة",
  Resolved: "محلول",
  Fresh: "حديثة",
  Stale: "قديمة",
  Flagged: "معلّمة",
  Online: "متصلة",
  "On duty": "في الخدمة",
  Disabled: "معطّل",
  Active: "نشط",
  "On": "مفعّل",

  /* ---------- floors, zones, rooms, cameras ---------- */
  Ground: "الأرضي",
  Upper: "العلوي",
  Parking: "الجراج",
  Rooftop: "السطح",
  Entrance: "المدخل",
  "East corridor": "الممر الشرقي",
  Elevators: "المصاعد",
  Lobby: "اللوبي",
  "Service yard": "ساحة الخدمة",
  Reception: "الاستقبال",
  Stairs: "السلالم",
  "Retail unit": "المحل التجاري",
  Lounge: "الصالة",
  "Meeting rooms": "قاعات الاجتماعات",
  "Stairwell B": "سلم ب",
  Terrace: "التراس",
  "Plant room": "غرفة المعدات",
  "Roof access": "مدخل السطح",
  "Terrace deck": "سطح التراس",
  "Lobby and entrance": "اللوبي والمدخل",
  "Core and corridors": "القلب والممرات",
  "Back of house": "المنطقة الخلفية",
  "Lounge and dining": "الصالة والمطعم",
  "Meeting rooms zone": "منطقة قاعات الاجتماعات",
  Plant: "المعدات",
  "Lobby north": "اللوبي الشمالي",
  "Lobby south": "اللوبي الجنوبي",
  "Main entrance": "المدخل الرئيسي",
  "Elevator bank": "مجموعة المصاعد",
  "Parking ramp": "منحدر الجراج",
  "Parking level 1": "الجراج المستوى الأول",
  "Restaurant terrace": "تراس المطعم",
  "Meeting room 2": "قاعة الاجتماعات 2",

  /* ---------- dashboard ---------- */
  "Good morning": "صباح الخير",
  "Good afternoon": "مساء الخير",
  "Good evening": "مساء الخير",
  "Every camera on site, and what it last saw.": "كل كاميرا في الموقع، وآخر ما رأته.",
  "Riverside Tower": "برج ريفرسايد",
  "48 Riverside Walk, Docklands": "48 ريفرسايد ووك، دوك لاندز",
  "48 RIVERSIDE WALK, DOCKLANDS": "48 ريفرسايد ووك، دوك لاندز",
  "Search cameras, zones or alerts": "ابحث عن كاميرا أو منطقة أو تنبيه",
  SYSTEM: "النظام",
  "System armed": "النظام مُفعّل",
  "Home mode": "الوضع المنزلي",
  "System disarmed": "النظام معطّل",
  "Every camera watched. Detections escalate.": "كل الكاميرات تحت المراقبة. الاكتشافات تُصعّد.",
  "Perimeter watched. Interior quiet.": "المحيط تحت المراقبة. الداخل هادئ.",
  "Cameras record, no alerts escalate.": "الكاميرات تسجّل، بدون تصعيد للتنبيهات.",
  "Total cameras": "إجمالي الكاميرات",
  "On this site": "في هذا الموقع",
  Connected: "متصلة",
  "Not reporting": "لا ترسل",
  "All reporting": "الكل يرسل",
  "Active emergencies": "طوارئ نشطة",
  "Not yet resolved": "لم تُحل بعد",
  "Critical alerts": "تنبيهات حرجة",
  "Active and critical": "نشطة وحرجة",
  "Resolved incidents": "حوادث محلولة",
  Closed: "مغلقة",
  "Security team": "فريق الأمن",
  "Members (demo roster)": "الأعضاء (قائمة تجريبية)",
  "Avg response time": "متوسط زمن الاستجابة",
  "To first action": "حتى أول إجراء",
  "Site health": "صحة الموقع",
  "Avg frame age": "متوسط عمر الصورة",
  "Stale frames": "صور قديمة",
  "Camera status overview": "حالة الكاميرات",
  "View all ›": "عرض الكل ›",
  "Incidents by type": "الحوادث حسب النوع",
  "Incidents over time": "الحوادث عبر الوقت",
  Daily: "يومي",
  Weekly: "أسبوعي",
  "Last 7 days, by calendar day. Demo data.": "آخر 7 أيام، حسب اليوم. بيانات تجريبية.",
  "Last 4 weeks, in rolling 7-day windows. Demo data.": "آخر 4 أسابيع، بمدة 7 أيام. بيانات تجريبية.",
  "Quick actions": "إجراءات سريعة",
  "Refresh →": "تحديث →",
  "Triage and resolve incidents": "فرز الحوادث وحلها",
  "Search and export reports": "البحث والتصدير",
  "Newest still from each camera": "أحدث لقطة من كل كاميرا",
  "Rooms and camera dots": "الغرف ومواقع الكاميرات",
  "Reach emergency services": "الاتصال بخدمات الطوارئ",
  "Notify the on-site team": "تنبيه فريق الموقع",
  "Recent incidents": "أحدث الحوادث",
  "Recent activity": "أحدث الأنشطة",
  "No open alerts": "لا تنبيهات مفتوحة",

  /* ---------- contacts ---------- */
  "Emergency services": "خدمات الطوارئ",
  "Official Egyptian emergency numbers and the on-site security team.":
    "أرقام الطوارئ المصرية الرسمية وفريق الأمن في الموقع.",
  "Official Egyptian emergency numbers, one tap to dial.": "أرقام الطوارئ المصرية الرسمية، بضغطة واحدة.",
  "These are the official Egyptian emergency numbers. Every button only opens your phone dialler — Terra Security never contacts emergency services on its own, and no call is placed automatically.":
    "دي أرقام الطوارئ المصرية الرسمية. كل زر بيفتح تطبيق الاتصال بس — Terra Security مابيتصلش بخدمات الطوارئ لوحده، ومفيش مكالمة بتتم تلقائيًا.",
  Ambulance: "الإسعاف",
  "Fire Department / Civil Protection": "المطافي / الحماية المدنية",
  Police: "الشرطة",
  "Traffic Police": "شرطة المرور",
  "Civil protection": "الحماية المدنية",
  "Medical emergencies, injuries and collapsed casualties.": "الطوارئ الطبية والإصابات والحالات الحرجة.",
  "Fire, smoke, burning smell or rescue operations.": "حريق أو دخان أو ريحة حريق أو عمليات إنقاذ.",
  "Intrusion, violence, theft and public safety.": "تسلل أو عنف أو سرقة أو أمن عام.",
  "Road accidents, blocked routes and traffic emergencies.": "حوادث الطرق والطرق المغلقة وطوارئ المرور.",
  "☎ Call Now": "☎ اتصل الآن",
  "On-site security team": "فريق الأمن في الموقع",
  "Admin · On-site security team · On duty": "أدمن · فريق الأمن في الموقع · في الخدمة",
  "Admin · On-site security team": "أدمن · فريق الأمن في الموقع",
  Admin: "أدمن",
  "Security Manager": "مدير أمن",
  "Security Member": "عضو أمن",
  "Security lead": "قائد الأمن",
  "Control room": "غرفة التحكم",
  "Patrol, ground floor": "دورية، الدور الأرضي",
  "Patrol, parking": "دورية، الجراج",
  "Roof and plant": "السطح والمعدات",

  /* ---------- team ---------- */
  Roster: "قائمة الفريق",
  "Manage members, roles and who receives emergency notifications.":
    "إدارة الأعضاء والأدوار ومين بيستلم إشعارات الطوارئ.",
  "Add Member": "إضافة عضو",
  "+ Add Member": "+ إضافة عضو",
  "Administrator access required": "مطلوب صلاحية أدمن",
  "Managing members needs an administrator role. Sign in with an administrator account, or use the demo switch below to review the management screens.":
    "إدارة الأعضاء محتاجة صلاحية أدمن. سجّل دخول بحساب أدمن، أو استخدم مفتاح التجربة تحت لمراجعة شاشات الإدارة.",
  "Enable demo administrator access": "تفعيل صلاحية أدمن تجريبية",
  "Demo administrator access enabled": "تم تفعيل صلاحية الأدمن التجريبية",
  "Demo administrator access disabled": "تم إيقاف صلاحية الأدمن التجريبية",
  "Demo administrator access is on": "صلاحية الأدمن التجريبية مفعّلة",
  "Signed in as administrator": "مسجّل دخول كأدمن",
  "Search by name, email, phone or role": "ابحث بالاسم أو الإيميل أو الرقم أو الدور",
  Members: "الأعضاء",
  Edit: "تعديل",
  Delete: "حذف",
  "Notifications on": "الإشعارات مفعّلة",
  "Notifications off": "الإشعارات متوقفة",
  "No members match": "لا يوجد أعضاء مطابقين",
  "Try another search or role filter.": "جرّب بحث تاني أو فلتر دور مختلف.",
  "Edit member": "تعديل عضو",
  "New member": "عضو جديد",
  "Add team member": "إضافة عضو للفريق",
  "Only administrators can change the roster.": "الأدمن بس اللي يقدر يعدّل قائمة الفريق.",
  "Full name *": "الاسم بالكامل *",
  "Phone number *": "رقم الموبايل *",
  "Email *": "الإيميل *",
  "Role *": "الدور *",
  "Job title": "المسمى الوظيفي",
  "Emergency notifications": "إشعارات الطوارئ",
  "Enabled for this member": "مفعّلة لهذا العضو",
  "Disabled for this member": "متوقفة لهذا العضو",
  Off: "متوقف",
  "Member status": "حالة العضو",
  "Active and assignable": "نشط وقابل للتكليف",
  "Disabled — not offered for assignment": "معطّل — مش بيظهر في التكليف",
  "Save changes": "حفظ التعديلات",
  "Add member": "إضافة عضو",
  "Delete member": "حذف العضو",
  "The member is removed from assignment lists and contacts.":
    "العضو هيتشال من قوائم التكليف وجهات الاتصال.",
  "Incidents already assigned to this member keep their history. New assignments will no longer offer them.":
    "الحوادث المسندة لهذا العضو هتفضل في سجلها. التكليفات الجديدة مش هتعرضه تاني.",
  "e.g. Patrol, parking": "مثال: دورية، الجراج",
  "e.g. Admin 6": "مثال: عضو 6",

  /* ---------- notifications ---------- */
  "Alerts raised by incidents, escalations and team assignments.":
    "تنبيهات من الحوادث والتصعيد وتكليفات الفريق.",
  "Mark all as read": "تعليم الكل كمقروء",
  "✓ Mark all as read": "✓ تعليم الكل كمقروء",
  "Critical alert": "تنبيه حرج",
  Escalation: "تصعيد",
  Assignment: "تكليف",
  System: "النظام",
  "All notifications": "كل الإشعارات",
  "Demo — nothing was sent": "تجريبي — مفيش حاجة اتبعتت",
  "View incident": "فتح الحادثة",
  "Mark read": "تعليم كمقروء",
  "No notifications here": "لا إشعارات هنا",
  "New incident alerts and escalations appear in this inbox.":
    "تنبيهات الحوادث الجديدة والتصعيد بتظهر في الصندوق ده.",
  "Show all": "عرض الكل",
  "Alarm and notification preferences": "إعدادات الإنذار والإشعارات",
  "Alarm sound": "صوت الإنذار",
  "Repeating siren for critical incidents. Browsers need one tap before audio can play.":
    "صفارة متكررة للحوادث الحرجة. المتصفح محتاج ضغطة واحدة قبل تشغيل الصوت.",
  "Alarm for new critical incidents": "إنذار للحوادث الحرجة الجديدة",
  "Shows the red alarm panel when a critical incident arrives.":
    "بيظهر بانر الإنذار الأحمر لما توصل حادثة حرجة.",
  "Notify team members who enabled notifications": "تنبيه أعضاء الفريق اللي فعّلوا الإشعارات",
  "Escalate critical alerts after": "تصعيد التنبيهات الحرجة بعد",
  "Escalation log": "سجل التصعيد",
  "Refresh inbox": "تحديث الإشعارات",
  "Nothing unread": "لا يوجد غير مقروء",
  "Inbox refreshed": "تم تحديث الإشعارات",

  /* ---------- history / filters ---------- */
  Reports: "التقارير",
  "Every incident on record. Search, filter and export.":
    "كل الحوادث المسجلة. ابحث وفلتر وصدّر.",
  "Export CSV": "تصدير CSV",
  Incidents: "الحوادث",
  "All types": "كل الأنواع",
  "All severities": "كل درجات الخطورة",
  "All statuses": "كل الحالات",
  From: "من",
  To: "إلى",
  "Search incidents": "بحث في الحوادث",
  "Search by ID, camera, location or description": "ابحث بالكود أو الكاميرا أو الموقع أو الوصف",
  "Search by Incident ID (e.g. INC-1012), camera or location":
    "ابحث بكود الحادثة (مثال INC-1012) أو الكاميرا أو الموقع",
  "No incidents match your filters": "لا توجد حوادث مطابقة للفلاتر",
  "No incidents on record": "لا توجد حوادث مسجلة",
  "Try removing a filter or searching for something else.": "جرّب تشيل فلتر أو تبحث بحاجة تانية.",
  "Check the Incident ID or widen the date range.": "راجع كود الحادثة أو وسّع نطاق التاريخ.",
  "Incidents will appear here once cameras report them.": "الحوادث هتظهر هنا لما الكاميرات تبلّغ عنها.",
  "Nothing here": "مفيش حاجة هنا",
  "There are no incidents in this group right now.": "مفيش حوادث في المجموعة دي حاليًا.",
  "Show all incidents": "عرض كل الحوادث",

  /* ---------- emergency page ---------- */
  "Incident response": "الاستجابة للحوادث",
  "Triage, assign and resolve incidents detected by the cameras.":
    "فرز الحوادث المكتشفة بالكاميرات وإسنادها وحلها.",
  "Active Emergencies": "الطوارئ النشطة",
  "Critical Incidents": "حوادث حرجة",
  "High Priority": "أولوية عالية",
  "Resolved Incidents": "حوادث محلولة",
  "Need attention": "تحتاج متابعة",
  "sample data": "بيانات تجريبية",

  /* ---------- cameras page ---------- */
  "Camera inspect": "فحص الكاميرات",
  "Newest still from every camera. Nothing here is live.":
    "أحدث لقطة من كل كاميرا. مفيش بث مباشر هنا.",
  "Search by name, ID, zone, floor or status": "ابحث بالاسم أو الكود أو المنطقة أو الطابق أو الحالة",
  "No cameras match": "لا توجد كاميرات مطابقة",
  "Try a different search or clear the floor and status filters.":
    "جرّب بحث مختلف أو امسح فلاتر الطابق والحالة.",
  "static snapshot": "لقطة ثابتة",
  "● Online": "● متصلة",
  "● Stale": "● قديمة",
  "● Offline": "● غير متصلة",

  /* ---------- map ---------- */
  "Tap a camera dot to see its details and last frame.":
    "اضغط على نقطة كاميرا تشوف تفاصيلها وآخر لقطة.",
  "Choose floor": "اختر الطابق",
  "Map legend": "دليل الخريطة",
  "Inspect frame": "▣ فحص الصورة",
  "Clear selection": "إلغاء التحديد",
  "No camera selected. Tap any dot on the plan.": "مفيش كاميرا محددة. اضغط أي نقطة على المخطط.",
  Sections: "الأقسام",
  "Active incidents": "الحوادث النشطة",
  "Active incidents on this camera": "الحوادث النشطة على الكاميرا دي",
  "None. This camera has no open incidents.": "لا يوجد. الكاميرا دي ملهاش حوادث مفتوحة.",
  "ID · Floor": "الكود · الطابق",
  "Last frame": "آخر لقطة",
  "Frame time": "وقت اللقطة",
  "Feed type": "نوع البث",
  Link: "الاتصال",
  Reporting: "يرسل",

  /* ---------- incident card / details ---------- */
  "View Details": "عرض التفاصيل",
  Acknowledge: "إقرار",
  Reassign: "إعادة إسناد",
  "Assign Member": "إسناد عضو",
  "Mark In Progress": "قيد المعالجة",
  "Resolve Incident": "حل الحادثة",
  "Incident details": "تفاصيل الحادثة",
  Description: "الوصف",
  Actions: "الإجراءات",
  "No incident image": "لا توجد صورة للحادثة",
  "No image was captured for this incident.": "مفيش صورة متسجلة للحادثة دي.",
  "Attach image": "إرفاق صورة",
  "Replace image": "استبدال الصورة",
  "View camera": "▣ عرض الكاميرا",
  "Show on map": "❖ عرض على الخريطة",
  "Response timeline": "تسلسل الاستجابة",
  "Awaiting first action": "في انتظار أول إجراء",

  /* ---------- sheets ---------- */
  "Alert log": "سجل التنبيهات",
  "Latest detections, newest first. Tap one to open its details.":
    "أحدث الاكتشافات، الأجدد أولًا. اضغط على واحد لفتح تفاصيله.",
  "Acknowledge all": "إقرار الكل",
  "✓⃝ Acknowledge all": "✓⃝ إقرار الكل",
  "Simulate a new critical detection": "محاكاة اكتشاف حرج جديد",
  "⚠ Simulate a new critical detection": "⚠ محاكاة اكتشاف حرج جديد",
  "Demo only: adds one new critical incident, which raises the alarm panel and siren. Nothing arrives on its own while the app is open.":
    "تجريبي فقط: بيضيف حادثة حرجة جديدة، وبيظهر بانر الإنذار والصفارة. مفيش حاجة بتيجي لوحدها والبرنامج مفتوح.",
  "Emergency line": "خط الطوارئ",
  "Call Fire brigade?": "الاتصال بالمطافي؟",
  "Confirm the number before you dial.": "اتأكد من الرقم قبل الاتصال.",
  Maintenance: "الصيانة",
  "Report a camera issue": "بلّغ عن مشكلة كاميرا",
  "Flagging a camera takes it out of the “connected” count.":
    "تعليم الكاميرا بيشيلها من عدد الكاميرات المتصلة.",
  "What is wrong?": "إيه المشكلة؟",
  "Frame is frozen": "الصورة واقفة",
  "Housing is loose": "الجسم مرتخي",
  "Blurry or out of focus": "الصورة مش واضحة",
  "Wrong angle after cleaning": "زاوية غلط بعد التنظيف",
  "⚑ Flag for maintenance": "⚑ تعليم للصيانة",
  "⚑ Report": "⚑ تبليغ",
  "⚑ Flagged": "⚑ معلّمة",
  "Remove photo": "حذف الصورة",
  "Signed in": "مسجّل دخول",
  "Member since": "عضو من",
  "Log out": "تسجيل الخروج",
  "Assign a team member": "إسناد عضو من الفريق",
  "Reassign incident": "إعادة إسناد الحادثة",
  "Choose who responds. The assignment is added to the incident timeline.":
    "اختار مين هيستجيب. الإسناد بيتضاف لتسلسل الحادثة.",
  "Demo roster with sample names. It is not connected to real staff accounts.":
    "قائمة تجريبية بأسماء نموذجية. مش متصلة بحسابات موظفين حقيقية.",
  "Demo roster. No individual staff are listed.": "قائمة تجريبية. مفيش أسماء أفراد.",
  "Resolution note (optional)": "ملاحظة الحل (اختياري)",
  "What was done?": "تم عمل إيه؟",
  "✓ Resolve incident": "✓ حل الحادثة",
  "This closes the incident. A resolved incident can no longer be changed.":
    "ده بيقفل الحادثة. الحادثة المحلولة مينفعش تتغير بعد كده.",
  "Export CSV report": "تصدير تقرير CSV",
  "⤓ Download CSV": "⤓ تنزيل CSV",
  "⧉ Copy CSV": "⧉ نسخ CSV",
  "Download CSV": "تنزيل CSV",
  "Copy CSV": "نسخ CSV",
  "Activity log": "سجل النشاط",
  "Recent activity": "أحدث الأنشطة",
  "Everything done in this session, newest first.": "كل اللي اتعمل في الجلسة دي، الأحدث أولًا.",
  "Demo administrator access": "صلاحية أدمن تجريبية",

  /* ---------- alarm ---------- */
  "CRITICAL ALARM": "إنذار حرج",
  "Stop alarm": "إيقاف الإنذار",
  "■ Stop alarm": "■ إيقاف الإنذار",
  "✓ Acknowledge alert": "✓ إقرار التنبيه",
  "Enable alarm sound": "🔊 تشغيل صوت الإنذار",
  "🔇 Mute sound": "🔇 كتم الصوت",
  "🔊 Sound on": "🔊 تشغيل الصوت",
  "Sound is off in your alarm preferences. Press “🔊 Sound on” to hear the siren.":
    "الصوت متوقف في إعدادات الإنذار. دوس على «🔊 تشغيل الصوت» عشان تسمع الصفارة.",
  "🔊 Test alarm sound": "🔊 تجربة صوت الإنذار",
  "🔊 Test alarm": "🔊 تجربة الإنذار",

  /* ---------- part 3: sign in and the security portal ---------- */
  "Sign in": "تسجيل الدخول",
  "Log in": "تسجيل الدخول",
  "Create administrator": "إنشاء حساب أدمن",
  "First administrator": "أول أدمن",
  Administrator: "أدمن",
  "Security member": "فرد أمن",
  "Sign in as": "الدخول كـ",
  "Phone number (optional)": "رقم الموبايل (اختياري)",
  "Security 1": "أمن 1",
  "Security 2": "أمن 2",
  "Administrators open the control dashboard.": "الأدمن بيفتح لوحة التحكم.",
  "Security members open the responder portal.": "فرد الأمن بيفتح بوابة الأمن.",
  "This account is a security member. Switch to Security member to sign in.":
    "الحساب ده فرد أمن. اختر «فرد أمن» عشان تسجّل الدخول.",
  "This account is an administrator. Switch to Administrator to sign in.":
    "الحساب ده أدمن. اختر «أدمن» عشان تسجّل الدخول.",
  "Tap an account to fill the form. Administrators get the control dashboard.":
    "دوس على حساب يملأ الفورم. الأدمن بيفتح لوحة التحكم.",
  "Tap an account to fill the form. Security members get the responder portal.":
    "دوس على حساب يملأ الفورم. فرد الأمن بيفتح بوابة الأمن.",
  "Demo accounts · password terra123": "حسابات تجريبية · كلمة المرور terra123",
  /* ---------- access gate: two doors, ID card, QR pass ---------- */
  Access: "الدخول",
  "Access requests": "طلبات الدخول",
  "Gate control": "بوابة الدخول",
  "Two doors, two checks. Choose who you are to continue.": "بابين وتأكيدين. اختر أنت مين عشان تكمل.",
  "Administrator sign-in": "دخول الأدمن",
  "Security sign-in": "دخول فرد الأمن",
  "Continue →": "متابعة →",
  "← Back to the two doors": "← رجوع للاختيار",
  "ID card photo · required": "صورة البطاقة · مطلوبة",
  "Upload card photo": "ارفع صورة البطاقة",
  "Replace card photo": "تغيير صورة البطاقة",
  "Request access": "طلب الدخول",
  "Cancel request": "إلغاء الطلب",
  "Try again": "حاول تاني",
  "Waiting for confirmation": "في انتظار التأكيد",
  "Access confirmed": "تم تأكيد الدخول",
  "Access declined": "تم رفض الدخول",
  "Access granted": "تم السماح بالدخول",
  "Sign-in check": "تأكيد الدخول",
  "Confirming sign-in": "جاري تأكيد الدخول",
  "Confirming your sign-in…": "جاري تأكيد تسجيل الدخول…",
  "Create account": "إنشاء الحساب",
  "ID card on file": "صورة البطاقة المرفقة",
  "Access pass": "تصريح الدخول",
  "Open request": "فتح الطلب",
  "No access requests": "مفيش طلبات دخول",
  "Sign in to continue": "سجّل الدخول للمتابعة",
  Restricted: "مقصور",
  Waiting: "في الانتظار",
  Confirmed: "مؤكد",
  Declined: "مرفوض",
  Scan: "مسح",
  "Confirm this member": "تأكيد العضو ده",
  "Security portal": "بوابة الأمن",
  "My shift": "ورديتي",
  Alerts: "التنبيهات",
  Assigned: "المُسندة",
  "Open alerts": "تنبيهات مفتوحة",
  "Assigned incidents": "الحوادث المُسندة",
  "Assigned to me": "مُسندة إليّ",
  "Your queued work": "شغلك المنتظر",
  "Emergency lines": "خطوط الطوارئ",
  "Call list": "قائمة الاتصال",
  "Team on duty": "الفريق في الخدمة",
  "My caseload": "حالاتي",
  "Nothing waiting": "مفيش حاجة منتظرة",
  "Site-wide": "على مستوى الموقع",
  Unread: "غير مقروء",
  You: "أنت",
  Yours: "تبعك",
  Open: "مفتوحة",
  "Acknowledge": "إقرار",
  "Start response": "بدء الاستجابة",
  "Resolve": "حل الحادثة",
  "Clear notifications": "مسح الإشعارات",
  "Mark all as read": "تحديد الكل كمقروء",
  "New incident": "حادثة جديدة",
  "Create incident": "إنشاء الحادثة",
  "Control room": "غرفة التحكم",
  "Loading your shift…": "جاري تحميل ورديتك…",
  "Playing the alarm siren…": "بيشتغل صوت الإنذار…",
  "Repeats while this critical alert is open. Sound cannot play when the app or browser tab is closed.":
    "بيتكرر طول ما التنبيه الحرج مفتوح. الصوت مش هيشتغل والبرنامج أو التاب مقفول.",
  Time: "الوقت",

  /* ---------- auth ---------- */
  "First administrator": "أول أدمن",
  "Administrators only": "للأدمن فقط",
  "Create administrator": "إنشاء حساب أدمن",
  "Log in": "تسجيل الدخول",
  "No administrator account exists on this device yet. Create the one account that can sign in.":
    "مفيش حساب أدمن على الجهاز ده لحد الآن. اعمل الحساب الوحيد اللي يقدر يدخل.",
  "Sign in with an administrator account. Public sign-up is disabled.":
    "سجّل دخول بحساب أدمن. إنشاء الحسابات متوقف.",
  "Administrator photo (optional)": "صورة الأدمن (اختياري)",
  "Full name": "الاسم بالكامل",
  "Email address": "البريد الإلكتروني",
  Password: "كلمة المرور",
  "Confirm password": "تأكيد كلمة المرور",
  Show: "إظهار",
  Hide: "إخفاء",
  "Passwords don't match.": "كلمتا المرور غير متطابقتين.",
  "This one-time setup is only shown while no administrator account exists. New accounts cannot be created after it.":
    "شاشة الإعداد دي بتظهر مرة واحدة بس لما مفيش حساب أدمن. بعدها مفيش حسابات جديدة بتتعمل.",
  "No sign-up. Accounts are managed by an administrator; only administrator accounts can sign in.":
    "مفيش تسجيل جديد. الحسابات بيديرها الأدمن، والأدمن بس اللي يقدر يدخل.",

  /* ---------- sign-in gate: every string on the lock screen and the two doors ---------- */
  "Email and password to open the dashboard.":
    "الإيميل وكلمة المرور لفتح لوحة التحكم.",
  "Your ID card photo is checked by the control room. You get a QR pass to show at the gate.":
    "صورة بطاقتك بتتراجع في غرفة التحكم. وهتاخد تصريح QR تعرضه على البوابة.",
  "The dashboard opens in a moment.": "لوحة التحكم هتفتح في لحظة.",
  "Your sign-in is confirmed.": "تسجيل الدخول اتأكد.",
  "Access request": "طلب دخول",
  "Show this QR pass at the gate. You are let in only after it is scanned and approved.":
    "اعرض تصريح الـQR ده على البوابة. مش هتدخل غير بعد ما يتمسح ويتوافق عليه.",
  "Control dashboard, cameras, team and access approvals.":
    "لوحة التحكم والكاميرات والفريق وموافقات الدخول.",
  "ID card photo, then a QR pass confirmed at the gate.":
    "صورة البطاقة، وبعدها تصريح QR بيتأكد على البوابة.",
  "No public sign-up and no entry without a confirmation. Administrators sign in with their own account; security members need an approved ID card and pass.":
    "مفيش تسجيل عام ومفيش دخول من غير تأكيد. الأدمن بيدخل بحسابه، وفرد الأمن محتاج بطاقة متوافق عليها وتصريح.",
  "Checking…": "جاري التحقق…",
  "Create and confirm": "إنشاء وتأكيد",
  "Create the first administrator": "إنشاء أول أدمن",
  "Demo administrator": "أدمن تجريبي",
  "Demo member": "فرد أمن تجريبي",
  "Use": "استخدم",
  "ID card preview": "معاينة البطاقة",
  "The whole card, readable. The control room checks it before confirming your pass.":
    "البطاقة كاملة وواضحة. غرفة التحكم بتراجعها قبل تأكيد التصريح.",
  "declined this request": "رفض الطلب ده",
  "Check your ID card photo and try again.": "راجع صورة بطاقتك وحاول تاني.",
  "Scan at the gate, or give this code to an administrator.":
    "امسحها على البوابة، أو ادّي الكود ده لأدمن.",
  "ID card attached": "صورة البطاقة مرفقة",
  "Ready for review": "جاهزة للمراجعة",
  "Missing": "ناقصة",
  "An administrator approves it under": "الأدمن بيوافق عليه من",
  "This screen updates on its own — you do not need to log in twice.":
    "الشاشة دي بتتحدث لوحدها — مش محتاج تسجّل دخول مرتين.",
  "Opening the dashboard…": "جاري فتح لوحة التحكم…",
  "The control room accepted your ID card. Your pass is": "غرفة التحكم وافقت على بطاقتك. تصريحك هو",
  ". Opening the portal…": ". جاري فتح بوابة الأمن…",
  "Enter the administrator's full name.": "اكتب اسم الأدمن بالكامل.",
  "Enter a valid email address.": "اكتب إيميل صحيح.",
  "Password must be at least 6 characters.": "كلمة المرور لازم 6 حروف على الأقل.",
  "Enter your password.": "اكتب كلمة المرور.",
  "An account with this email already exists.": "فيه حساب بالإيميل ده بالفعل.",
  "Upload a photo of your ID card before continuing.": "ارفع صورة بطاقتك قبل ما تكمل.",
  "This account is a security member. Go back and choose Security member.":
    "الحساب ده فرد أمن. ارجع واختر «فرد أمن».",
  "This account is an administrator. Go back and choose Administrator.":
    "الحساب ده أدمن. ارجع واختر «أدمن».",

  /* ---------- splash ---------- */
  "LINKING CAMERAS": "جاري ربط الكاميرات",
  "TAP ANYWHERE TO SKIP": "اضغط أي مكان للتخطي",

  /* ---------- chart / activity / tags ---------- */
  Today: "اليوم",
  "Incident history": "سجل الحوادث",
  "Call for assist": "طلب مساعدة",
  "Send update": "إرسال تحديث",
  FIRE: "حريق",
  INTRUSION: "تسلل",
  MOTION: "حركة",
  TAMPER: "تلاعب",
  SEEN: "تم الاطلاع",
  RESOLVED: "محلول",
  "System Armed": "تفعيل النظام",
  "Camera inspected": "فحص كاميرا",
  "Frame flagged stale": "صورة قديمة مرصودة",
  "Incident acknowledged": "تم إقرار الحادثة",
  "Incident resolved": "تم حل الحادثة",
  "Marked in progress": "تم تحويلها لقيد المعالجة",
  "Incident image attached": "تم إرفاق صورة للحادثة",

  /* ---------- demo incident descriptions ---------- */
  "Smoke signature detected near the boiler intake.": "تم رصد دخان قرب مدخل الغلاية.",
  "Person on foot inside the vehicle ramp after hours.": "شخص ماشي على رجله في منحدر العربيات بعد ساعات العمل.",
  "Movement in a corridor that is normally empty at night.": "حركة في ممر عادة بيكون فاضي بالليل.",
  "Camera housing nudged, view angle shifted by 6 degrees.": "جسم الكاميرا اتحرك، وزاوية الرؤية اتغيرت 6 درجات.",
  "Person reported down near the elevator bank.": "بلاغ عن شخص ساقط قرب المصاعد.",
  "Side door held open, unidentified person entered the lobby.": "الباب الجانبي مفتوح، وشخص غير معروف دخل اللوبي.",
  "Vehicle scraped a pillar on parking level 1.": "عربية خدشت عمود في الجراج المستوى الأول.",
  "Altercation between two people in the lobby.": "مشاجرة بين شخصين في اللوبي.",
  "Unattended bag left on the restaurant terrace.": "شنطة متروكة على تراس المطعم.",
  "Smoke alarm triggered by kitchen steam near the lounge.": "إنذار الدخان اشتغل بسبب بخار المطبخ قرب الصالة.",
  "Roof access door left unlocked.": "باب السطح سايب مفتوح.",
  "Two people climbing the service yard fence.": "شخصين بيطلعوا سور ساحة الخدمة.",
  "Water spill in meeting room 2.": "تسريب مياه في قاعة الاجتماعات 2.",
  "Person photographing the main entrance for a long time.": "شخص بيصوّر المدخل الرئيسي لفترة طويلة.",
  "Overheated panel in the plant room.": "لوحة كهرباء سخنت في غرفة المعدات.",
  "Stairwell door alarm triggered repeatedly.": "إنذار باب السلم اشتغل أكتر من مرة.",
  "Simulated detection: heat and smoke signature in the service yard.":
    "اكتشاف محاكى: حرارة ودخان في ساحة الخدمة.",

  /* ---------- leftovers ---------- */
  Sat: "السبت",
  Sun: "الأحد",
  Mon: "الاثنين",
  Tue: "الثلاثاء",
  Wed: "الأربعاء",
  Thu: "الخميس",
  Fri: "الجمعة",
  Incident: "الحادث",
  ambulance: "إسعاف",
  police: "شرطة",
  traffic: "مرور",
  "Lobby north · No issues": "اللوبي الشمالي · لا مشاكل",
  "STILL · NOT LIVE": "لقطة ثابتة · مش بث مباشر",
  "NO SIGNAL": "لا إشارة",
  "NO FRAME RECEIVED": "لم تُستلم صورة",
  "No frame available": "لا توجد صورة",
  "No frame received · camera offline": "لم تُستلم صورة · الكاميرا غير متصلة",
  "No member with notifications enabled": "مفيش عضو مفعّل الإشعارات",
  "Escalation only raises an in-app alert and records the time. It does not message anyone else yet.":
    "التصعيد بيرفع تنبيه داخل التطبيق وبيسجّل الوقت بس. لسه مش بيبعت لحد تاني.",

  /* ---------- pages: cameras, map, team, access, inbox ---------- */
  "Every camera shows a": "كل كاميرا بتعرض",
  ". No live video streams are connected. Frames older than 2 minutes are marked stale so they are never mistaken for live footage.":
    ". مفيش بث فيديو مباشر متصل. الصور الأقدم من دقيقتين بتتعلم كقديمة عشان ميتاخدش عنها إنها بث مباشر.",
  "● FRESH": "● حديثة",
  "● STALE": "● قديمة",
  "▭ NO FRAME RECEIVED": "▭ لم تُستلم صورة",
  "These incidents are": "الحوادث دي",
  "seeded in the app. Your actions work, but nothing is saved after a reload and no cameras are connected yet.":
    "بيانات تجريبية مزروعة في التطبيق. أفعالك بتشتغل، بس مفيش حاجة بتتحفظ بعد إعادة التحميل ومفيش كاميرات متصلة لحد الآن.",
  "Unattended vehicle idling by the parking barrier for 25 minutes.":
    "عربية متروكة واقفة على حاجز الجراج لمدة 25 دقيقة.",
  "Slip and fall reported by the meeting room 2 door.": "بلاغ عن انزلاق وسقوط عند باب قاعة الاجتماعات 2.",
  "⤓ Export CSV": "⤓ تصدير CSV",
  "The on-site security team and the official Egyptian emergency numbers.":
    "فريق الأمن في الموقع وأرقام الطوارئ المصرية الرسمية.",
  "Control room, night shift": "غرفة التحكم، وردية ليلية",
  "— authorisation is checked here and in the save/delete handlers.":
    "— الصلاحية بتتراجع هنا وفي معالجات الحفظ والحذف.",
  "🔔 Notifications on": "🔔 الإشعارات مفعّلة",
  "🔇 Notifications off": "🔇 الإشعارات متوقفة",
  "✎ Edit": "✎ تعديل",
  "🗑 Delete": "🗑 حذف",
  "Nobody enters without a confirmation. Scan the member's QR pass, check the ID card, then approve or decline.":
    "محدش بيدخل من غير تأكيد. امسح تصريح الـQR بتاع العضو، راجع صورة البطاقة، وبعدها وافق أو ارفض.",
  "waiting": "في الانتظار",
  "Decided": "تم البت فيه",
  "A security member who signs in with an ID card photo appears here, with a QR pass to approve.":
    "فرد الأمن اللي بيسجّل دخول بصورة بطاقة بيظهر هنا، ومعه تصريح QR للموافقة عليه.",
  "🗑 Clear notifications": "🗑 مسح الإشعارات",
  "↗ View incident": "↗ فتح الحادثة",
  "✓ Mark read": "✓ تعليم كمقروء",
  "⟳ Refresh inbox": "⟳ تحديث الإشعارات",
  "Incident escalated": "تم تصعيد الحادثة",
  "Opened 2K at 08:13": "فتح 2K الساعة 08:13",
  "View these cameras →": "عرض الكاميرات دي →",
  "cameras) has no floor plan yet, so it is not drawn here.":
    "كاميرا) ملهاش مخطط طابق لحد الآن، فمش مرسومة هنا.",
};

const AR_MONTHS = {
  Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
  Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر",
};
const arCount = (n, one, two, many) =>
  String(n) === "1" ? one : String(n) === "2" ? two : `${n} ${many}`;
const arMins = (n) =>
  String(n) === "1" ? "دقيقة" : String(n) === "2" ? "دقيقتين" : `${n} دقائق`;
const AR_TYPES = {
  fire: "حريق", accident: "حادث", intrusion: "تسلل", violence: "عنف",
  "suspicious activity": "نشاط مريب", other: "طوارئ أخرى",
};

// Phrases that contain a number or a name. Keys are regular expressions.
const PATTERNS = [
  [
    /^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}), (\d{2}:\d{2})$/,
    (m, d, mo, y, t) => `${d} ${AR_MONTHS[mo]} ${y}, ${t}`,
  ],
  [/^(\d+) open$/, "$1 مفتوح"],
  [/^(\d+) UNREAD$/i, "$1 غير مقروء"],
  [/^(\d+) unread$/, "$1 غير مقروء"],
  [/^(\d+) shown$/, "$1 معروض"],
  [/^(\d+) of (\d+)$/, "$1 من $2"],
  [/^(\d+) active$/, "$1 نشط"],
  [/^(\d+) recorded$/, "$1 مسجّل"],
  [/^(\d+) of (\d+) cameras$/, "$1% من الكاميرات"],
  [/^(\d+)% of cameras$/, "$1% من الكاميرات"],
  [/^(\d+) of (\d+) cameras connected$/, "$1 من $2 كاميرا متصلة"],
  [/^(\d+) camera$/, "$1 كاميرا"],
  [/^(\d+) cameras$/, "$1 كاميرا"],
  [/^(\d+)\/(\d+) online$/, "$1\/$2 متصلة"],
  [/^(\d+) ON THIS FLOOR$/, "$1 في هذا الطابق"],
  [/^SINCE (.+)$/, "منذ $1"],
  [/^Refreshed (.+)$/, "آخر تحديث $1"],
  [/^List refreshed (.+)$/, "تم تحديث القائمة $1"],
  [/^Statuses refreshed (.+) · showing (\d+) of (\d+)$/, (m, t, a, b) => `تم تحديث الحالات ${t} · معروض ${a} من ${b}`],
  [/^Statuses refreshed (.+)$/, "تم تحديث الحالات $1"],
  [/^Last frame (.+)$/, "آخر لقطة $1"],
  [/^([A-Za-z0-9-]+) · unacknowledged, escalation recorded \(demo\)$/, "$1 · من غير إقرار، تم تسجيل التصعيد (تجريبي)"],
  [/^Escalated: (.+) still unacknowledged$/, "تصعيد: $1 لسه من غير إقرار"],
  [
    /^Critical (.+) open for (\d+) min\. Prepared for (\d+) team members? \((.+)\) — demo only, nothing is sent\.$/,
    (m, type, mins, n, who) =>
      `حرج: ${AR_TYPES[type] || type} مفتوح من ${arMins(mins)}. مجهّز لـ ${arCount(n, "عضو", "عضوين", "أعضاء")} (${who
        .split(", ")
        .map((x) => lookup(x) || x)
        .join(", ")}) — تجريبي فقط، مفيش حاجة بتتبعت.`,
  ],
  [
    /^Critical (.+) open for (\d+) min\. Prepared for (\d+) team members? — demo only, nothing is sent\.$/,
    (m, type, mins, n) =>
      `حرج: ${AR_TYPES[type] || type} مفتوح من ${arMins(mins)}. مجهّز لـ ${arCount(n, "عضو", "عضوين", "أعضاء")} — تجريبي فقط، مفيش حاجة بتتبعت.`,
  ],
  [/^([A-Z]{2,}-\d+) escalated$/, (m, id) => `تم تصعيد الحادثة ${id}`],
  [
    /^(\d+) members? would receive this alert \(demo — nothing is sent\)\.$/,
    (m, n) =>
      n === "1"
        ? "عضو واحد هيستلم التنبيه ده (تجريبي — مفيش حاجة بتتبعت)."
        : `${n} أعضاء هيستلموا التنبيه ده (تجريبي — مفيش حاجة بتتبعت).`,
  ],
    [
    /^\((\d+) cameras?\) has no floor plan yet, so it is not drawn here\.$/,
    (m, n) => `(${n} كاميرا) ملهاش مخطط طابق لحد الآن، فمش مرسومة هنا.`,
  ],
  [/^Captured (.+)$/, "تم التصوير $1"],
  [/^just now$/, "الآن"],
  [/^(\d+)m ago$/, "قبل $1 دقيقة"],
  [/^(\d+)h ago$/, "قبل $1 ساعة"],
  [/^(\d+)d ago$/, "قبل $1 يوم"],
  [/^(\d+)s ago$/, "قبل $1 ثانية"],
  [/^(\d+)m (\d+)s$/, "$1 د $2 ث"],
  [/^(\d+)s$/, "$1 ث"],
  [/^(\d+) seconds$/, "$1 ثانية"],
  [/^(\d+) minutes$/, "$1 دقيقة"],
  [/^(\d+) members$/, "$1 عضو"],
  [/^(\d+) shown · (\d+) receive notifications$/, "$1 معروض · $2 بيستلموا إشعارات"],
  [/^Security team · (\d+)$/, "فريق الأمن · $1"],
  [/^(\d+) open alert$/, "$1 تنبيه مفتوح"],
  [/^(\d+) open alerts$/, "$1 تنبيه مفتوح"],
  [/^Escalate critical alerts after (.+)$/, "تصعيد التنبيهات الحرجة بعد $1"],
  [/^Good morning, (.+)$/, "صباح الخير، $1"],
  [/^Good afternoon, (.+)$/, "مساء الخير، $1"],
  [/^Good evening, (.+)$/, "مساء الخير، $1"],
  [/^Delete (.+)\?$/, "حذف $1؟"],
  [/^Resolve (.+)\?$/, "حل $1؟"],
  [/^Call (.+) now$/, "اتصل بـ $1 الآن"],
  [/^Back to (.+)$/, "رجوع إلى $1"],
  [/^Incident (.+) was not found$/, "الحادثة $1 غير موجودة"],
  [/^Demo — nothing was sent$/, "تجريبي — مفيش حاجة اتبعتت"],
  [/^(\d+) incident$/, "$1 حادثة"],
  [/^(\d+) incidents$/, "$1 حادثة"],
  [/^(.+) escalated$/, "$1 تم تصعيدها"],
  [/^Site overview · (.+)$/i, (m, s) => "نظرة عامة على الموقع · " + s],
  // search boxes prefix their text with a magnifier glyph
  [/^⌕\s+(.+)$/, (m, s) => "⌕  " + (DICT[s.trim()] || s)],
  [/^⌕\s{2}(.+)$/, (m, s) => "⌕  " + (DICT[s.trim()] || s)],
  [/^Detected by (.+)$/, "اكتُشفت بواسطة $1"],
  [/^Access QR for (.+)$/, "تصريح QR لـ $1"],
  [/^password terra123$/i, "كلمة المرور terra123"],
  [/^Assigned to (.+) \((.+)\)$/, "أُسندت إلى $1 ($2)"],
  [/^Team · (.+)$/, "الفريق · $1"],
  [/^Prepared for (.+) \(demo\)$/, "مجهّز لـ $1 (تجريبي)"],
  [/^(\d+) critical incident still open\. SMS, WhatsApp and push notifications are not connected — this inbox is local to this browser\.$/,
    "$1 حادثة حرجة لسه مفتوحة. SMS وواتساب والإشعارات الفورية مش متصلة — الصندوق ده محلي على المتصفح."],
  [/^(\d+) critical incidents still open\. SMS, WhatsApp and push notifications are not connected — this inbox is local to this browser\.$/,
    "$1 حادثة حرجة لسه مفتوحة. SMS وواتساب والإشعارات الفورية مش متصلة — الصندوق ده محلي على المتصفح."],
];

const ATTRS = ["placeholder", "title", "aria-label", "alt"];

const originals = new Map(); // Element -> { text?: string, attrs?: {name: value} }
const textOriginals = new Map(); // Text node -> original string
let active = false;
let observer = null;
let scheduled = false;

const lookup = (raw) => {
  const t = raw.trim();
  if (!t) return null;
  if (Object.prototype.hasOwnProperty.call(DICT, t)) return DICT[t];
  const lower = t.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(DICT, lower)) return DICT[lower];
  for (const [re, rep] of PATTERNS) {
    if (!re.test(t)) continue;
    const out = t.replace(re, rep);
    // Nested values keep their own translation, e.g. "Captured 50s ago" -> "تم التصوير قبل 50 ثانية".
    const m = t.match(re);
    const inner = m && m[1] ? lookup(m[1]) : null;
    return inner && out.includes(m[1]) ? out.replace(m[1], inner) : out;
  }
  // Comma lists of known words (e.g. "Ground, Upper") are translated part by part.
  if (t.includes(", ")) {
    const parts = t.split(", ");
    const out = parts.map((p) => DICT[p] || p);
    if (out.some((v, i) => v !== parts[i])) return out.join(", ");
  }
  // Compound labels (e.g. "Admin · Control room · On duty") are translated part by part.
  if (t.includes(" · ")) {
    const parts = t.split(" · ");
    const out = parts.map((p) => {
      if (Object.prototype.hasOwnProperty.call(DICT, p)) return DICT[p];
      for (const [re, rep] of PATTERNS) if (re.test(p)) return p.replace(re, rep);
      return p;
    });
    if (out.join(" · ") !== t) return out.join(" · ");
  }
  return null;
};

const shouldSkip = (el) =>
  !el ||
  el.nodeType !== 1 ||
  el.closest("[data-i18n-skip]") ||
  ["SCRIPT", "STYLE", "PRE", "CODE", "INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);

function translateAttrs(el) {
  let saved = originals.get(el);
  ATTRS.forEach((a) => {
    if (!el.hasAttribute || !el.hasAttribute(a)) return;
    const raw = el.getAttribute(a);
    const ar = lookup(raw);
    if (!ar || ar === raw) return;
    if (!saved) saved = {};
    if (!saved.attrs) saved.attrs = {};
    if (!(a in saved.attrs)) saved.attrs[a] = raw;
    el.setAttribute(a, ar);
  });
  if (saved) originals.set(el, saved);
}

function translateText(el) {
  const kids = el.childNodes;
  if (!kids.length) return;
  for (let i = 0; i < kids.length; i++) if (kids[i].nodeType !== 3) return;
  const raw = el.textContent;
  const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m) return;
  const core = m[2];
  const ar = lookup(core);
  if (!ar || ar === core) return;
  const isFirst = !originals.has(el);
  if (isFirst) originals.set(el, { text: raw });
  el.textContent = m[1] + ar + m[3];
}

// Text nodes that live next to other elements (e.g. the label inside a nav
// button next to its icon) are translated on their own.
function translateTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = n.parentElement;
      if (!p || shouldSkip(p)) return NodeFilter.FILTER_REJECT;
      if (textOriginals.has(n)) return NodeFilter.FILTER_REJECT;
      if (originals.has(p) && p.childNodes.length === 1) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const found = [];
  while (walker.nextNode()) found.push(walker.currentNode);
  for (const n of found) {
    const raw = n.nodeValue;
    const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) continue;
    const core = m[2];
    const ar = lookup(core);
    if (!ar || ar === core) continue;
    textOriginals.set(n, raw);
    n.nodeValue = m[1] + ar + m[3];
  }
}

// Form fields carry their label in an attribute (placeholder / title), so they
// are translated even though their text content is left alone.
const skipAttrs = (el) => !el || el.nodeType !== 1 || !!el.closest("[data-i18n-skip]");

function translateTree(root) {
  if (!root || !active) return;
  const nodes = root.querySelectorAll ? root.querySelectorAll("*") : [];
  if (root.nodeType === 1 && !skipAttrs(root)) translateAttrs(root);
  for (const el of nodes) {
    if (!skipAttrs(el)) translateAttrs(el);
    if (shouldSkip(el)) continue;
    translateText(el);
  }
  translateTextNodes(root);
}

function restore(root) {
  textOriginals.forEach((raw, n) => {
    if (!root || root.nodeType !== 1 || root.contains(n)) n.nodeValue = raw;
  });
  textOriginals.clear();
  originals.forEach((saved, el) => {
    if (root && root.nodeType === 1 && !root.contains(el)) return;
    if (saved.text != null) el.textContent = saved.text;
    if (saved.attrs) Object.entries(saved.attrs).forEach(([a, v]) => el.setAttribute(a, v));
  });
  originals.clear();
}

const schedule = () => {
  if (!active || scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    if (active) translateTree(document.body);
  });
};

export function enableArabic() {
  if (active) return;
  active = true;
  document.documentElement.lang = "ar";
  document.documentElement.dir = "rtl";
  translateTree(document.body);
  observer = new MutationObserver(schedule);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
}

export function disableArabic() {
  active = false;
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  restore(document.body);
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
}

/** Language state for the shell. Persists in localStorage as `terra_lang`. */
export function useLanguage() {
  // The app opens in Arabic; the «EN» switch in the header still turns it back.
  const [lang, setLang] = useState("en");
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    if (lang === "ar") enableArabic();
    else disableArabic();
    store.set("terra_lang", lang);
    return () => {
      disableArabic();
    };
  }, [lang]);

  const toggle = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  return { lang, toggle };
}
