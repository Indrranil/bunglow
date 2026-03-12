// frontend/src/App.jsx
// NOTE: This is a comprehensive reference implementation.
// For production, split each section into its own component file.

import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

// ─── TRANSLATIONS (abbreviated — full version in translations.js) ─
const T = {
  en: {
    appTitle:"Bungalow Manager", loginAs:"Login as", ownerLogin:"Owner", caretakerLogin:"Caretaker",
    password:"Password", enterPassword:"Enter password", signIn:"Sign In", switchLang:"मराठी",
    dashboard:"Dashboard", expenses:"Expenses", tasks:"Tasks", property:"Property",
    inventory:"Inventory", settings:"Settings", logout:"Logout",
    electricityCost:"Electricity Cost", newPurchases:"New Purchases", serviceRepairs:"Service & Repairs",
    caretakerSalary:"Caretaker Salary", totalExpense:"Total Monthly Expense",
    thisMonth:"This Month", unitsConsumed:"units", vsLastMonth:"vs last month",
    yearlyExpenses:"Yearly Expense Overview", propertyStatus:"Property Status",
    cleaningStatus:"Cleaning Status", gardenStatus:"Garden Status",
    inventoryAlerts:"Inventory Alerts", maintenanceAlerts:"Maintenance Alerts",
    viewDetails:"View Details", back:"← Back", filter:"Filter", all:"All",
    goodMorning:"Good Morning", caretakerName:"Ramesh", tasksDone:"tasks done today",
    todayTasks:"Today's Tasks", uploadMeter:"Upload Meter Photo",
    cleaningProof:"Cleaning Proof", uploadExpense:"Upload Expense / Bill",
    inventoryUsed:"Inventory Used", reportIssue:"Report Issue",
    gardenPhoto:"Garden Photo", tapToStart:"Tap to start",
    uploadPhoto:"Upload Photo", addNote:"Add Note (Optional)",
    submit:"Submit", cancel:"Cancel", success:"Submitted Successfully!",
    chooseTask:"Quick Actions", recordVoice:"Record Voice Note",
    task1:"Sweep all 3 floors", task2:"Mop ground floor", task3:"Clean bathrooms",
    task4:"Water garden plants", task5:"Upload electricity meter",
    task6:"Wipe kitchen counters", done:"Done", pending:"Pending",
    leave:"Leave", leaveDay:"Leave Day", markLeave:"Mark Leave",
    calendar:"Calendar", monthView:"Month View",
    newItems:"New Items", shoppingList:"Shopping List",
    discardItem:"Discard Item", register:"Daily Register",
    gasCylinders:"Gas Cylinders", cylinder:"Cylinder", refill:"Refill",
    cannotRefill:"Cannot Refill Yet", predictedEmpty:"Predicted Empty",
    mailingList:"Mailing List", addEmail:"Add Email",
    notifications:"Notifications", markAllRead:"Mark All Read",
    streak:"Current Streak", longestStreak:"Longest Streak", badges:"Badges",
    xpPoints:"XP Points", completionRate:"30-day Completion",
    addItem:"Add Item", editItem:"Edit Item", serviceHistory:"Service History",
    addService:"Log Service", nextService:"Next Service Due",
    wifiBill:"WiFi Bill", societyMaintenance:"Society Maintenance",
    waterBill:"Water Bill", propertyTax:"Property Tax",
    urgency:"Urgency", normal:"Normal", urgent:"Urgent", low:"Low",
    discardType:"Discard Type", wornOut:"Worn Out", brokenByGuest:"Broken by Guest",
    damagedCleaning:"Damaged During Cleaning", replacementNeeded:"Replacement Needed",
    taskSchedule:"Task Schedule", addTask:"Add Task", recurrence:"Recurrence",
    daily:"Daily", weekly:"Weekly", monthly:"Monthly", once:"Once",
    configSettings:"Configuration", proofPhotos:"Proof Photos",
    duplicateWarning:"⚠️ Possible duplicate photo detected",
  },
  mr: {
    appTitle:"बंगला व्यवस्थापन", loginAs:"म्हणून लॉगिन करा", ownerLogin:"मालक", caretakerLogin:"काळजीवाहक",
    password:"पासवर्ड", enterPassword:"पासवर्ड टाका", signIn:"लॉगिन करा", switchLang:"English",
    dashboard:"डॅशबोर्ड", expenses:"खर्च", tasks:"कामे", property:"मालमत्ता",
    inventory:"साठा", settings:"सेटिंग्ज", logout:"लॉगआउट",
    electricityCost:"वीज खर्च", newPurchases:"नवीन खरेदी", serviceRepairs:"दुरुस्ती",
    caretakerSalary:"पगार", totalExpense:"एकूण मासिक खर्च",
    thisMonth:"या महिन्यात", unitsConsumed:"युनिट", vsLastMonth:"मागील महिन्यापेक्षा",
    yearlyExpenses:"वार्षिक खर्चाचा आढावा", propertyStatus:"मालमत्तेची स्थिती",
    cleaningStatus:"साफसफाईची स्थिती", gardenStatus:"बागेची स्थिती",
    inventoryAlerts:"साठा सूचना", maintenanceAlerts:"देखभाल सूचना",
    viewDetails:"तपशील पहा", back:"← मागे", filter:"फिल्टर", all:"सर्व",
    goodMorning:"सुप्रभात", caretakerName:"रमेश", tasksDone:"आज कामे पूर्ण",
    todayTasks:"आजची कामे", uploadMeter:"मीटर फोटो टाका",
    cleaningProof:"साफसफाईचा पुरावा", uploadExpense:"खर्च / बिल टाका",
    inventoryUsed:"सामान वापरले", reportIssue:"बिघाड नोंदवा",
    gardenPhoto:"बागेचा फोटो", tapToStart:"सुरू करण्यासाठी दाबा",
    uploadPhoto:"फोटो टाका", addNote:"नोंद टाका (ऐच्छिक)",
    submit:"पाठवा", cancel:"रद्द करा", success:"यशस्वीरित्या पाठवले!",
    chooseTask:"जलद कृती", recordVoice:"आवाज नोंदवा",
    task1:"तीन मजले झाडा", task2:"खालचा मजला पुसा", task3:"स्वच्छतागृहे साफ करा",
    task4:"बागेला पाणी द्या", task5:"वीज मीटर फोटो टाका",
    task6:"स्वयंपाकघर पुसा", done:"पूर्ण", pending:"प्रलंबित",
    leave:"सुट्टी", leaveDay:"सुट्टीचा दिवस", markLeave:"सुट्टी नोंदवा",
    calendar:"दिनदर्शिका", monthView:"मासिक दृश्य",
    newItems:"नवीन वस्तू", shoppingList:"खरेदी यादी",
    discardItem:"वस्तू टाका", register:"दैनंदिन नोंदणी",
    gasCylinders:"गॅस सिलिंडर", cylinder:"सिलिंडर", refill:"भरा",
    cannotRefill:"अजून भरता येणार नाही", predictedEmpty:"अंदाजे संपणार",
    mailingList:"ईमेल यादी", addEmail:"ईमेल जोडा",
    notifications:"सूचना", markAllRead:"सर्व वाचले",
    streak:"सलग दिवस", longestStreak:"सर्वाधिक सलग", badges:"बिल्ले",
    xpPoints:"XP गुण", completionRate:"३० दिवस पूर्णता",
    addItem:"वस्तू जोडा", editItem:"वस्तू बदला", serviceHistory:"सेवा इतिहास",
    addService:"सेवा नोंदवा", nextService:"पुढील सेवा",
    wifiBill:"WiFi बिल", societyMaintenance:"सोसायटी देखभाल",
    waterBill:"पाणी बिल", propertyTax:"मालमत्ता कर",
    urgency:"निकड", normal:"सामान्य", urgent:"तातडीचे", low:"कमी",
    discardType:"टाकण्याचे कारण", wornOut:"जुने झाले", brokenByGuest:"पाहुण्यांनी तोडले",
    damagedCleaning:"साफसफाईत खराब झाले", replacementNeeded:"नवीन हवे",
    taskSchedule:"काम वेळापत्रक", addTask:"काम जोडा", recurrence:"वारंवारता",
    daily:"दररोज", weekly:"साप्ताहिक", monthly:"मासिक", once:"एकदाच",
    configSettings:"सेटिंग्ज", proofPhotos:"पुरावा फोटो",
    duplicateWarning:"⚠️ हा फोटो आधीच वापरला आहे असे वाटते",
  }
};

// ─── MOCK DATA (replace with API calls) ──────────────────────────
const MOCK = {
  dashboard: {
    expenses: { electricity: 4200, grocery: 5100, repair: 2800, purchase: 3640, salary: 18000, wifi: 999, society_maintenance: 3500 },
    totalThisMonth: 38239,
    yearlyData: [
      { month:"Apr", electricity:3200, groceries:4500, repairs:800, purchases:1200, salary:18000 },
      { month:"May", electricity:3800, groceries:5200, repairs:0, purchases:3400, salary:18000 },
      { month:"Jun", electricity:4100, groceries:4800, repairs:2200, purchases:800, salary:18000 },
      { month:"Jul", electricity:4600, groceries:5500, repairs:0, purchases:1500, salary:18000 },
      { month:"Aug", electricity:5200, groceries:6000, repairs:1800, purchases:2200, salary:18000 },
      { month:"Sep", electricity:4800, groceries:5000, repairs:3500, purchases:900, salary:18000 },
      { month:"Oct", electricity:3900, groceries:4700, repairs:0, purchases:4200, salary:18000 },
      { month:"Nov", electricity:3400, groceries:4300, repairs:600, purchases:1100, salary:18000 },
      { month:"Dec", electricity:3100, groceries:5800, repairs:0, purchases:6500, salary:18000 },
      { month:"Jan", electricity:2800, groceries:4200, repairs:1200, purchases:1800, salary:18000 },
      { month:"Feb", electricity:3000, groceries:4400, repairs:0, purchases:2100, salary:18000 },
      { month:"Mar", electricity:4200, groceries:5100, repairs:2800, purchases:3600, salary:18000 },
    ],
    taskSummary: { done: 5, pending: 1, leave: 0, total: 6 },
    inventoryAlerts: [
      { id:"inv-001", name:"AC Unit - Floor 1", next_service_date:"2026-04-01", location:"Floor 1" },
      { id:"inv-004", name:"Water Purifier", next_service_date:"2026-03-20", location:"Kitchen" },
    ],
    gasStatus: [
      { cylinder_no:1, refill_date:"2026-03-03", empty_date:"2026-03-02", predictedEmpty:"2026-05-02", canRefill:{canRefill:true} },
      { cylinder_no:2, empty_date:"2026-03-05", refill_date:null, predictedEmpty:null, canRefill:{canRefill:false, reason:"Wait 18 more days", canRefillOn:"2026-03-18"} },
    ],
    pendingShoppingRequests: 3,
    caretakerStats: { current_streak:12, longest_streak:34, xp_points:480, badges:["🌟 Week Warrior"] },
  },
  tasks: [
    { id:"tl-1", task_name_en:"Sweep all 3 floors", task_name_mr:"तीन मजले झाडा", status:"done", icon:"🧹", requires_photo:true, proof_urls:"/uploads/sample.jpg" },
    { id:"tl-2", task_name_en:"Mop ground floor", task_name_mr:"खालचा मजला पुसा", status:"done", icon:"🫧", requires_photo:true },
    { id:"tl-3", task_name_en:"Clean bathrooms", task_name_mr:"स्वच्छतागृहे साफ करा", status:"pending", icon:"🚿", requires_photo:true },
    { id:"tl-4", task_name_en:"Water garden plants", task_name_mr:"बागेला पाणी द्या", status:"pending", icon:"🌿", requires_photo:true },
    { id:"tl-5", task_name_en:"Upload electricity meter", task_name_mr:"वीज मीटर फोटो टाका", status:"pending", icon:"⚡", requires_photo:true },
    { id:"tl-6", task_name_en:"Wipe kitchen counters", task_name_mr:"स्वयंपाकघर पुसा", status:"pending", icon:"🍳", requires_photo:false },
  ],
  inventory: [
    { id:"inv-001", name:"AC Unit - Floor 1", category:"appliance", location:"Floor 1", condition:"good", next_service_date:"2026-04-01", photo_url:null },
    { id:"inv-002", name:"AC Unit - Floor 2", category:"appliance", location:"Floor 2", condition:"good", next_service_date:"2026-04-01", photo_url:null },
    { id:"inv-003", name:"Geyser", category:"appliance", location:"Floor 1 Bath", condition:"good", next_service_date:"2027-01-01", photo_url:null },
    { id:"inv-006", name:"Rose Bush", category:"plant", location:"Garden East", condition:"good", photo_url:null },
  ],
  shopping: [
    { id:"s1", item_name:"Dustbin bags (large)", description:"Need for kitchen", urgency:"urgent", status:"pending", requested_by_name:"Ramesh" },
    { id:"s2", item_name:"Tissue paper rolls ×6", description:"All floors", urgency:"normal", status:"pending", requested_by_name:"Ramesh" },
    { id:"s3", item_name:"Toilet cleaner", description:"2 bottles", urgency:"low", status:"acknowledged", requested_by_name:"Ramesh" },
  ],
};

// ─── SHARED UI COMPONENTS ────────────────────────────────────────
const colors = {
  primary:"#2563eb", bg:"#f7f8fc", card:"white", dark:"#1a1a2e",
  green:"#27ae60", red:"#e74c3c", orange:"#e67e22", yellow:"#f39c12",
  purple:"#9b59b6", teal:"#1abc9c", blue:"#3498db",
};

const Card = ({ children, onClick, style = {} }) => (
  <div onClick={onClick} style={{
    background:"white", borderRadius:16, border:"1.5px solid #f0f0f0",
    boxShadow:"0 2px 12px rgba(0,0,0,0.05)", ...style,
    cursor: onClick ? "pointer" : "default",
    transition: onClick ? "all 0.2s" : undefined,
  }}
  onMouseEnter={onClick ? e => { e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.1)"; e.currentTarget.style.transform = "translateY(-1px)"; } : undefined}
  onMouseLeave={onClick ? e => { e.currentTarget.style.boxShadow = "0 2px 12px rgba(0,0,0,0.05)"; e.currentTarget.style.transform = "translateY(0)"; } : undefined}
  >
    {children}
  </div>
);

const Badge = ({ children, color = colors.blue }) => (
  <span style={{ background: color + "20", color, padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:700, fontFamily:"'DM Sans',sans-serif" }}>{children}</span>
);

const Btn = ({ children, onClick, variant="primary", size="md", style={} }) => {
  const styles = {
    primary: { background:`linear-gradient(135deg,${colors.primary},#1d4ed8)`, color:"white", border:"none" },
    danger: { background:`linear-gradient(135deg,${colors.red},#c0392b)`, color:"white", border:"none" },
    ghost: { background:"transparent", color:colors.primary, border:`2px solid ${colors.primary}` },
    light: { background:"#f5f5f5", color:"#555", border:"2px solid #e8e8e8" },
    success: { background:`linear-gradient(135deg,${colors.green},#2ecc71)`, color:"white", border:"none" },
  };
  const sizes = {
    sm: { padding:"8px 16px", fontSize:13 },
    md: { padding:"12px 20px", fontSize:14 },
    lg: { padding:"16px 28px", fontSize:16 },
  };
  return (
    <button onClick={onClick} style={{
      borderRadius:12, cursor:"pointer", fontWeight:700,
      fontFamily:"'DM Sans',sans-serif", transition:"all 0.2s",
      ...styles[variant], ...sizes[size], ...style
    }}>{children}</button>
  );
};

const Input = ({ label, value, onChange, type="text", placeholder, style={} }) => (
  <div style={{ marginBottom:16 }}>
    {label && <div style={{ fontSize:13, fontWeight:700, color:"#666", marginBottom:6, fontFamily:"'DM Sans',sans-serif" }}>{label}</div>}
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ width:"100%", padding:"12px 14px", borderRadius:12, border:"2px solid #e8e8e8", fontSize:14,
               fontFamily:"'DM Sans',sans-serif", outline:"none", boxSizing:"border-box", ...style }}
      onFocus={e => e.target.style.borderColor = colors.primary}
      onBlur={e => e.target.style.borderColor = "#e8e8e8"}
    />
  </div>
);

const Modal = ({ title, onClose, children, wide = false }) => (
  <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:500, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
    <div style={{ background:"white", borderRadius:20, width:"100%", maxWidth:wide?700:480, maxHeight:"90vh", overflowY:"auto", boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
      <div style={{ padding:"20px 24px", borderBottom:"1px solid #f0f0f0", display:"flex", justifyContent:"space-between", alignItems:"center", position:"sticky", top:0, background:"white", zIndex:1 }}>
        <span style={{ fontWeight:800, fontSize:16, fontFamily:"'Sora',sans-serif", color:colors.dark }}>{title}</span>
        <button onClick={onClose} style={{ background:"none", border:"none", fontSize:20, cursor:"pointer", color:"#999", lineHeight:1 }}>✕</button>
      </div>
      <div style={{ padding:"24px" }}>{children}</div>
    </div>
  </div>
);

const Toast = ({ msg, onClose }) => (
  msg ? <div style={{ position:"fixed", bottom:24, left:"50%", transform:"translateX(-50%)", background:colors.dark, color:"white", padding:"14px 24px", borderRadius:14, zIndex:1000, fontWeight:700, fontFamily:"'DM Sans',sans-serif", fontSize:14, boxShadow:"0 8px 24px rgba(0,0,0,0.3)", maxWidth:320, textAlign:"center" }}>
    {msg} <button onClick={onClose} style={{ background:"none", border:"none", color:"#aaa", cursor:"pointer", marginLeft:8 }}>✕</button>
  </div> : null
);

// ─── GAS CYLINDER PANEL ──────────────────────────────────────────
const GasPanel = ({ t, gasStatus, onRefill }) => (
  <Card style={{ padding:"18px 20px" }}>
    <div style={{ fontWeight:800, fontSize:14, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:14 }}>🔥 {t.gasCylinders}</div>
    {gasStatus.map(c => (
      <div key={c.cylinder_no} style={{ background:"#fff8f0", borderRadius:12, padding:"14px 16px", marginBottom:10, border:"1.5px solid #f0d0b0" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ fontWeight:700, fontSize:14 }}>🛢️ {t.cylinder} {c.cylinder_no}</span>
          <Badge color={c.refill_date && !c.empty_date ? colors.green : colors.orange}>
            {c.refill_date && !c.canRefill?.canRefill === false ? "Active" : c.empty_date && !c.refill_date ? "Empty" : "Active"}
          </Badge>
        </div>
        <div style={{ fontSize:12, color:"#888", marginTop:6, fontFamily:"'DM Sans',sans-serif" }}>
          {c.refill_date && <div>Last refill: {c.refill_date}</div>}
          {c.empty_date && !c.refill_date && <div style={{ color:colors.red }}>Empty: {c.empty_date}</div>}
          {c.predictedEmpty && <div>Predicted empty: ~{c.predictedEmpty}</div>}
          {!c.canRefill?.canRefill && <div style={{ color:colors.red, fontWeight:700, marginTop:4 }}>{t.cannotRefill} — {c.canRefill?.reason}</div>}
        </div>
        {onRefill && (
          <Btn size="sm" variant={c.canRefill?.canRefill ? "success" : "light"} 
            style={{ marginTop:10 }} onClick={() => c.canRefill?.canRefill && onRefill(c.cylinder_no)}>
            {c.canRefill?.canRefill ? `✅ ${t.refill}` : `🔒 ${t.cannotRefill}`}
          </Btn>
        )}
      </div>
    ))}
  </Card>
);

// ─── GAMIFICATION PANEL ──────────────────────────────────────────
const GamificationPanel = ({ t, stats }) => {
  if (!stats) return null;
  const xpToNext = 100 - (stats.xp_points % 100);
  const level = Math.floor(stats.xp_points / 100) + 1;
  const streakPct = Math.min((stats.current_streak / 30) * 100, 100);

  return (
    <Card style={{ padding:"20px", background:"linear-gradient(135deg,#1a1a2e,#0f3460)", color:"white" }}>
      <div style={{ fontWeight:800, fontSize:15, fontFamily:"'Sora',sans-serif", marginBottom:16 }}>🏆 My Progress</div>
      
      {/* Level & XP */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <div>
          <div style={{ fontSize:24, fontWeight:800, fontFamily:"'Sora',sans-serif" }}>Level {level}</div>
          <div style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{stats.xp_points} XP total</div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:20 }}>🔥 {stats.current_streak}</div>
          <div style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{t.streak}</div>
        </div>
      </div>
      
      {/* XP bar */}
      <div style={{ background:"rgba(255,255,255,0.15)", borderRadius:8, height:8, marginBottom:4 }}>
        <div style={{ background:"#f39c12", borderRadius:8, height:8, width:`${100-xpToNext}%`, transition:"width 0.5s" }} />
      </div>
      <div style={{ fontSize:11, color:"rgba(255,255,255,0.5)", marginBottom:16 }}>{xpToNext} XP to next level</div>

      {/* Streak ring */}
      <div style={{ marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"rgba(255,255,255,0.7)", marginBottom:6 }}>
          <span>Monthly streak goal (30 days)</span>
          <span>{stats.current_streak}/30</span>
        </div>
        <div style={{ background:"rgba(255,255,255,0.15)", borderRadius:8, height:12 }}>
          <div style={{ background:`linear-gradient(90deg, #27ae60, #2ecc71)`, borderRadius:8, height:12, width:`${streakPct}%`, transition:"width 0.5s", position:"relative" }}>
            {streakPct >= 10 && <span style={{ position:"absolute", right:6, top:"-1px", fontSize:10, color:"white", fontWeight:700 }}>{stats.current_streak}🔥</span>}
          </div>
        </div>
      </div>

      {/* Badges */}
      {stats.badges?.length > 0 && (
        <div>
          <div style={{ fontSize:12, color:"rgba(255,255,255,0.6)", marginBottom:8 }}>{t.badges}</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {stats.badges.map((b,i) => (
              <span key={i} style={{ background:"rgba(255,255,255,0.15)", padding:"4px 10px", borderRadius:20, fontSize:13 }}>{b}</span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

// ─── CALENDAR VIEW ───────────────────────────────────────────────
const CalendarView = ({ t, tasks, onClose }) => {
  const [selectedDate, setSelectedDate] = useState(null);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  // Build completion map from tasks
  const completionMap = {};
  Object.entries(tasks).forEach(([date, dayTasks]) => {
    const done = dayTasks.filter(t => t.status === 'done').length;
    const total = dayTasks.filter(t => t.status !== 'leave').length;
    const isLeave = dayTasks.some(t => t.status === 'leave' || t.leave_day);
    completionMap[date] = { done, total, isLeave, pct: total > 0 ? done/total : 0 };
  });

  const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  
  return (
    <Modal title={`📅 ${t.monthView} — ${now.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}`} onClose={onClose} wide>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2, marginBottom:12 }}>
        {dayNames.map(d => <div key={d} style={{ textAlign:"center", fontSize:12, fontWeight:700, color:"#888", padding:"6px 0" }}>{d}</div>)}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4 }}>
        {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} />)}
        {Array.from({length:daysInMonth},(_,i) => {
          const d = i + 1;
          const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
          const info = completionMap[dateStr];
          const isToday = d === now.getDate();
          
          let bg = "#f8f8f8", color = "#555";
          if (info?.isLeave) { bg="#e8f0ff"; color="#3498db"; }
          else if (info?.pct === 1) { bg="#e8f8f1"; color=colors.green; }
          else if (info?.pct > 0) { bg="#fef9e7"; color=colors.yellow; }
          else if (info?.total > 0) { bg="#fdedec"; color=colors.red; }
          
          return (
            <div key={d} onClick={() => setSelectedDate(dateStr)}
              style={{ background:bg, borderRadius:10, padding:"8px 4px", textAlign:"center", cursor:"pointer", border:isToday?"2.5px solid "+colors.primary:"2px solid transparent", transition:"all 0.2s" }}>
              <div style={{ fontSize:13, fontWeight:isToday?800:600, color:isToday?colors.primary:color }}>{d}</div>
              {info && !info.isLeave && <div style={{ fontSize:9, fontWeight:700, color }}>{info.done}/{info.total}</div>}
              {info?.isLeave && <div style={{ fontSize:9, color }}>🏖️</div>}
            </div>
          );
        })}
      </div>
      
      {/* Legend */}
      <div style={{ display:"flex", gap:12, marginTop:16, flexWrap:"wrap", fontSize:12, color:"#666" }}>
        <span>🟢 All done</span><span>🟡 Partial</span><span>🔴 Missed</span><span>🔵 Leave</span><span>⬜ No tasks</span>
      </div>

      {/* Selected date tasks */}
      {selectedDate && tasks[selectedDate] && (
        <div style={{ marginTop:20, background:"#f8f8fc", borderRadius:14, padding:16 }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>{selectedDate}</div>
          {tasks[selectedDate].map((task,i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom:"1px solid #eee" }}>
              <span style={{ fontSize:18 }}>{task.status==='done'?'✅':task.status==='leave'?'🏖️':'⏳'}</span>
              <span style={{ fontSize:13, color:"#333" }}>{t[`task${i+1}`] || task.task_name_en}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};

// ─── INVENTORY PANEL ──────────────────────────────────────────────
const InventoryPanel = ({ t, items, isOwner }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [form, setForm] = useState({ name:"", category:"appliance", location:"", service_interval_days:"", next_service_date:"" });

  const categories = ["appliance","electronics","furniture","plant","fixture","other"];
  const catColors = { appliance:colors.blue, electronics:colors.purple, furniture:colors.orange, plant:colors.green, fixture:colors.teal, other:"#888" };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h2 style={{ margin:0, fontFamily:"'Sora',sans-serif", fontSize:20 }}>📦 {t.inventory}</h2>
        <Btn size="sm" onClick={() => setShowAddModal(true)}>+ {t.addItem}</Btn>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:14 }}>
        {items.map(item => {
          const dueDate = item.next_service_date ? new Date(item.next_service_date) : null;
          const daysUntil = dueDate ? Math.ceil((dueDate - new Date()) / 86400000) : null;
          const isUrgent = daysUntil !== null && daysUntil <= 14;
          
          return (
            <Card key={item.id} onClick={() => setSelectedItem(item)} style={{ padding:"16px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div style={{ flex:1 }}>
                  <Badge color={catColors[item.category] || "#888"}>{item.category}</Badge>
                  <div style={{ fontWeight:700, fontSize:14, margin:"8px 0 4px", color:colors.dark, fontFamily:"'Sora',sans-serif" }}>{item.name}</div>
                  {item.location && <div style={{ fontSize:12, color:"#888" }}>📍 {item.location}</div>}
                </div>
                {item.photo_url && (
                  <div style={{ width:48, height:48, borderRadius:10, background:"#f0f0f0", overflow:"hidden", marginLeft:10, flexShrink:0 }}>
                    <img src={item.photo_url} alt={item.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                  </div>
                )}
              </div>
              {isUrgent && (
                <div style={{ marginTop:10, background:"#fff3cd", borderRadius:8, padding:"6px 10px", fontSize:12, fontWeight:700, color:"#e67e22" }}>
                  ⚠️ Service due in {daysUntil} days ({item.next_service_date})
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {showAddModal && (
        <Modal title={t.addItem} onClose={() => setShowAddModal(false)}>
          <Input label="Item Name*" value={form.name} onChange={v => setForm(f=>({...f,name:v}))} />
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#666", marginBottom:6, fontFamily:"'DM Sans',sans-serif" }}>Category</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {categories.map(c => (
                <button key={c} onClick={() => setForm(f=>({...f,category:c}))} style={{
                  padding:"6px 14px", borderRadius:20, border:`2px solid ${form.category===c?catColors[c]:"#e0e0e0"}`,
                  background:form.category===c?catColors[c]+"20":"white", color:form.category===c?catColors[c]:"#888",
                  cursor:"pointer", fontWeight:700, fontSize:12
                }}>{c}</button>
              ))}
            </div>
          </div>
          <Input label="Location (e.g. Floor 2 - Bedroom)" value={form.location} onChange={v => setForm(f=>({...f,location:v}))} />
          <Input label="Service Interval (days)" type="number" value={form.service_interval_days} onChange={v => setForm(f=>({...f,service_interval_days:v}))} />
          <Input label="Next Service Date" type="date" value={form.next_service_date} onChange={v => setForm(f=>({...f,next_service_date:v}))} />
          <div style={{ background:"#f8f8f8", borderRadius:12, padding:20, textAlign:"center", border:"2px dashed #ddd", marginBottom:16, cursor:"pointer" }}>
            <div style={{ fontSize:32 }}>📷</div>
            <div style={{ fontSize:13, color:"#888", marginTop:6 }}>Upload Item Photo</div>
          </div>
          <div style={{ display:"flex", gap:12 }}>
            <Btn variant="light" onClick={() => setShowAddModal(false)} style={{ flex:1 }}>{t.cancel}</Btn>
            <Btn variant="primary" style={{ flex:2 }} onClick={() => { setShowAddModal(false); }}>Add Item</Btn>
          </div>
        </Modal>
      )}

      {selectedItem && (
        <Modal title={selectedItem.name} onClose={() => setSelectedItem(null)} wide>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:20 }}>
            {[
              ["Category", selectedItem.category],
              ["Location", selectedItem.location || "—"],
              ["Condition", selectedItem.condition || "good"],
              ["Next Service", selectedItem.next_service_date || "—"],
              ["Brand", selectedItem.brand || "—"],
              ["Purchase Date", selectedItem.purchase_date || "—"],
            ].map(([k,v]) => (
              <div key={k} style={{ background:"#f8f8fc", borderRadius:10, padding:"10px 14px" }}>
                <div style={{ fontSize:11, color:"#888", marginBottom:2 }}>{k}</div>
                <div style={{ fontWeight:700, fontSize:14 }}>{v}</div>
              </div>
            ))}
          </div>
          
          <div style={{ fontWeight:800, fontSize:14, marginBottom:12, fontFamily:"'Sora',sans-serif" }}>📋 {t.serviceHistory}</div>
          <div style={{ background:"#f8f8f8", borderRadius:12, padding:14, fontSize:13, color:"#888", textAlign:"center" }}>
            No service records yet
          </div>
          
          {isOwner && (
            <div style={{ display:"flex", gap:10, marginTop:20 }}>
              <Btn size="sm" variant="ghost" style={{ flex:1 }}>✏️ {t.editItem}</Btn>
              <Btn size="sm" variant="primary" style={{ flex:1 }}>🔧 {t.addService}</Btn>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

// ─── SHOPPING REQUESTS PANEL ─────────────────────────────────────
const ShoppingPanel = ({ t, requests, isOwner }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ item_name:"", description:"", quantity:"", urgency:"normal" });

  const urgencyColor = { low:"#888", normal:colors.blue, urgent:colors.red };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h2 style={{ margin:0, fontFamily:"'Sora',sans-serif", fontSize:20 }}>🛒 {t.shoppingList}</h2>
        {!isOwner && <Btn size="sm" onClick={() => setShowAdd(true)}>+ Add Request</Btn>}
      </div>

      {requests.map(r => (
        <Card key={r.id} style={{ padding:"14px 16px", marginBottom:10 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div>
              <div style={{ fontWeight:700, fontSize:14, color:colors.dark }}>{r.item_name}</div>
              {r.description && <div style={{ fontSize:12, color:"#888", marginTop:2 }}>{r.description}</div>}
              {r.quantity && <div style={{ fontSize:12, color:"#666", marginTop:2 }}>Qty: {r.quantity}</div>}
            </div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
              <Badge color={urgencyColor[r.urgency] || "#888"}>{r.urgency}</Badge>
              <Badge color={r.status==="pending"?colors.orange:r.status==="purchased"?colors.green:colors.blue}>{r.status}</Badge>
            </div>
          </div>
          {isOwner && r.status === "pending" && (
            <div style={{ display:"flex", gap:8, marginTop:10 }}>
              <Btn size="sm" variant="light" style={{ flex:1 }}>Acknowledge</Btn>
              <Btn size="sm" variant="success" style={{ flex:1 }}>Mark Purchased</Btn>
            </div>
          )}
        </Card>
      ))}

      {showAdd && (
        <Modal title="Add Shopping Request" onClose={() => setShowAdd(false)}>
          <Input label="Item Name*" value={form.item_name} onChange={v => setForm(f=>({...f,item_name:v}))} />
          <Input label="Description" value={form.description} onChange={v => setForm(f=>({...f,description:v}))} />
          <Input label="Quantity" value={form.quantity} onChange={v => setForm(f=>({...f,quantity:v}))} />
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#666", marginBottom:6 }}>Urgency</div>
            <div style={{ display:"flex", gap:8 }}>
              {["low","normal","urgent"].map(u => (
                <button key={u} onClick={() => setForm(f=>({...f,urgency:u}))} style={{
                  flex:1, padding:"10px", borderRadius:10, border:`2px solid ${form.urgency===u?urgencyColor[u]:"#e0e0e0"}`,
                  background:form.urgency===u?urgencyColor[u]+"20":"white", cursor:"pointer", fontWeight:700,
                  color:form.urgency===u?urgencyColor[u]:"#888", fontSize:12
                }}>{u}</button>
              ))}
            </div>
          </div>
          <div style={{ background:"#f8f8f8", borderRadius:12, padding:20, textAlign:"center", border:"2px dashed #ddd", marginBottom:16, cursor:"pointer" }}>
            <div style={{ fontSize:32 }}>📷</div>
            <div style={{ fontSize:13, color:"#888", marginTop:6 }}>Add Photo (optional)</div>
          </div>
          <div style={{ display:"flex", gap:12 }}>
            <Btn variant="light" style={{ flex:1 }} onClick={() => setShowAdd(false)}>{t.cancel}</Btn>
            <Btn variant="primary" style={{ flex:2 }} onClick={() => setShowAdd(false)}>{t.submit}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── DISCARD PANEL ───────────────────────────────────────────────
const DiscardPanel = ({ t }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ item_name:"", discard_type:"worn_out", reason:"", replacement_needed:false });
  
  const discardTypes = [
    { key:"worn_out", en:"Worn Out", mr:"जुने झाले", icon:"🗑️" },
    { key:"broken_by_guest", en:"Broken by Guest", mr:"पाहुण्यांनी तोडले", icon:"💔" },
    { key:"damaged_during_cleaning", en:"Damaged Cleaning", mr:"साफसफाईत खराब", icon:"🧹" },
    { key:"other", en:"Other", mr:"इतर", icon:"📌" },
  ];

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h2 style={{ margin:0, fontFamily:"'Sora',sans-serif", fontSize:20 }}>🗑️ {t.discardItem}</h2>
        <Btn size="sm" onClick={() => setShowAdd(true)}>+ Log Discard</Btn>
      </div>

      <Card style={{ padding:20, textAlign:"center", color:"#aaa" }}>
        No discarded items yet — good maintenance!
      </Card>

      {showAdd && (
        <Modal title="Discard / Report Damaged Item" onClose={() => setShowAdd(false)}>
          <Input label="Item Name*" value={form.item_name} onChange={v => setForm(f=>({...f,item_name:v}))} />
          
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#666", marginBottom:8 }}>Type of Discard / Damage</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {discardTypes.map(dt => (
                <button key={dt.key} onClick={() => setForm(f=>({...f,discard_type:dt.key}))} style={{
                  padding:"12px 8px", borderRadius:12, border:`2px solid ${form.discard_type===dt.key?colors.red:"#e0e0e0"}`,
                  background:form.discard_type===dt.key?"#fdedec":"white", cursor:"pointer", textAlign:"center"
                }}>
                  <div style={{ fontSize:24 }}>{dt.icon}</div>
                  <div style={{ fontSize:12, fontWeight:700, color:form.discard_type===dt.key?colors.red:"#666", marginTop:4 }}>{dt.en}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#666", marginBottom:6 }}>Reason / Description</div>
            <textarea value={form.reason} onChange={e => setForm(f=>({...f,reason:e.target.value}))}
              placeholder="Describe what happened..."
              style={{ width:"100%", borderRadius:12, border:"2px solid #e0e0e0", padding:"12px 14px", fontSize:14, resize:"none", height:80, boxSizing:"border-box", outline:"none", fontFamily:"'DM Sans',sans-serif" }} />
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
            <div style={{ background:"#f8f8f8", borderRadius:12, padding:16, textAlign:"center", cursor:"pointer", border:"2px dashed #ddd" }}>
              <div style={{ fontSize:28 }}>📷</div>
              <div style={{ fontSize:12, color:"#888", marginTop:4 }}>Photo of item</div>
            </div>
            <div style={{ background:"#f8f8f8", borderRadius:12, padding:16, textAlign:"center", cursor:"pointer", border:"2px dashed #ddd" }}>
              <div style={{ fontSize:28 }}>🎙️</div>
              <div style={{ fontSize:12, color:"#888", marginTop:4 }}>Voice note</div>
            </div>
          </div>

          <label style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16, cursor:"pointer" }}>
            <input type="checkbox" checked={form.replacement_needed} onChange={e => setForm(f=>({...f,replacement_needed:e.target.checked}))}
              style={{ width:18, height:18 }} />
            <span style={{ fontSize:14, fontWeight:600, color:"#555" }}>Replacement needed?</span>
          </label>

          <div style={{ display:"flex", gap:12 }}>
            <Btn variant="light" style={{ flex:1 }} onClick={() => setShowAdd(false)}>{t.cancel}</Btn>
            <Btn variant="danger" style={{ flex:2 }} onClick={() => setShowAdd(false)}>🗑️ {t.submit}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── SETTINGS PANEL ──────────────────────────────────────────────
const SettingsPanel = ({ t, lang }) => {
  const [activeTab, setActiveTab] = useState("mailing");
  const [mailingList, setMailingList] = useState([
    { id:"m1", name:"Primary Owner", email:"owner@example.com", is_active:true },
    { id:"m2", name:"Co-Owner", email:"coowner@example.com", is_active:true },
  ]);
  const [showAddMail, setShowAddMail] = useState(false);
  const [newMail, setNewMail] = useState({ name:"", email:"" });
  const [config, setConfig] = useState([
    { key:"meter_reading_hour", value:"10", label:"Meter Reading Hour (0-23)", category:"electricity" },
    { key:"electricity_rate_per_unit", value:"9", label:"Electricity Rate (₹/unit)", category:"electricity" },
    { key:"pre_service_alert_days", value:"3", label:"Service Alert Days Before", category:"notifications" },
    { key:"weekly_report_day", value:"MON", label:"Weekly Report Day", category:"notifications" },
    { key:"monthly_report_day", value:"1", label:"Monthly Report Day", category:"notifications" },
    { key:"gas_cylinder_min_gap_days", value:"15", label:"Gas Cylinder Min Gap (days)", category:"gas" },
    { key:"gas_cylinder_avg_duration_days", value:"60", label:"Avg Cylinder Duration (days)", category:"gas" },
    { key:"caretaker_salary", value:"18000", label:"Caretaker Monthly Salary (₹)", category:"payroll" },
  ]);

  const tabs = ["mailing", "config", "bills", "schedule"];

  return (
    <div>
      <h2 style={{ fontFamily:"'Sora',sans-serif", fontSize:20, marginBottom:20 }}>⚙️ {t.settings}</h2>
      
      <div style={{ display:"flex", gap:0, background:"white", borderRadius:14, border:"1.5px solid #f0f0f0", marginBottom:20, overflow:"hidden" }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            flex:1, padding:"12px 8px", border:"none", background:activeTab===tab?"#f0f4ff":"white",
            color:activeTab===tab?colors.primary:"#888", fontWeight:700, fontSize:13, cursor:"pointer",
            borderBottom:activeTab===tab?`2.5px solid ${colors.primary}`:"2.5px solid transparent",
            fontFamily:"'DM Sans',sans-serif", textTransform:"capitalize"
          }}>{tab === "mailing" ? "📧 Emails" : tab === "config" ? "⚙️ Config" : tab === "bills" ? "💳 Bills" : "📋 Schedule"}</button>
        ))}
      </div>

      {activeTab === "mailing" && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <div style={{ fontWeight:700, color:colors.dark }}>Owner Mailing List</div>
            <Btn size="sm" onClick={() => setShowAddMail(true)}>+ Add</Btn>
          </div>
          {mailingList.map(m => (
            <Card key={m.id} style={{ padding:"14px 16px", marginBottom:8, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontWeight:700, fontSize:14 }}>{m.name}</div>
                <div style={{ fontSize:12, color:"#888" }}>{m.email}</div>
              </div>
              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                <Badge color={m.is_active?colors.green:"#888"}>{m.is_active?"Active":"Inactive"}</Badge>
                <button style={{ background:"none", border:"none", color:colors.red, cursor:"pointer", fontSize:16 }}>🗑️</button>
              </div>
            </Card>
          ))}
          {showAddMail && (
            <Modal title="Add Email to Mailing List" onClose={() => setShowAddMail(false)}>
              <Input label="Name" value={newMail.name} onChange={v => setNewMail(m=>({...m,name:v}))} />
              <Input label="Email" type="email" value={newMail.email} onChange={v => setNewMail(m=>({...m,email:v}))} />
              <div style={{ display:"flex", gap:12 }}>
                <Btn variant="light" style={{ flex:1 }} onClick={() => setShowAddMail(false)}>Cancel</Btn>
                <Btn style={{ flex:2 }} onClick={() => { setMailingList(l=>[...l,{id:Date.now(),name:newMail.name,email:newMail.email,is_active:true}]); setShowAddMail(false); }}>Add</Btn>
              </div>
            </Modal>
          )}
        </div>
      )}

      {activeTab === "config" && (
        <div>
          <div style={{ fontWeight:700, color:colors.dark, marginBottom:14 }}>System Configuration (editable in-app)</div>
          {["electricity","notifications","gas","payroll"].map(cat => (
            <div key={cat} style={{ marginBottom:20 }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>{cat}</div>
              {config.filter(c => c.category === cat).map(c => (
                <div key={c.key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"white", borderRadius:12, padding:"12px 16px", marginBottom:6, border:"1.5px solid #f0f0f0" }}>
                  <div>
                    <div style={{ fontSize:14, fontWeight:600, color:colors.dark }}>{c.label}</div>
                    <div style={{ fontSize:11, color:"#aaa", fontFamily:"monospace" }}>{c.key}</div>
                  </div>
                  <input value={c.value} onChange={e => setConfig(cfg => cfg.map(cc => cc.key===c.key?{...cc,value:e.target.value}:cc))}
                    style={{ width:80, padding:"6px 10px", borderRadius:8, border:"2px solid #e0e0e0", textAlign:"right", fontSize:14, fontWeight:700, outline:"none" }} />
                </div>
              ))}
            </div>
          ))}
          <Btn variant="primary" style={{ width:"100%", marginTop:8 }}>💾 Save All Config</Btn>
        </div>
      )}

      {activeTab === "bills" && (
        <div>
          <div style={{ fontWeight:700, color:colors.dark, marginBottom:14 }}>Recurring Bills</div>
          {[
            { name:"WiFi Bill", amount:999, due_day:1, frequency:"monthly", last_paid:"2026-02-28" },
            { name:"Society Maintenance", amount:3500, due_day:5, frequency:"monthly", last_paid:"2026-02-28" },
            { name:"Water Bill", amount:500, due_day:15, frequency:"monthly", last_paid:"2026-02-15" },
            { name:"Property Tax", amount:15000, due_day:1, frequency:"annually", last_paid:"2025-04-01" },
          ].map((b,i) => (
            <Card key={i} style={{ padding:"14px 16px", marginBottom:8 }}>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:14 }}>{b.name}</div>
                  <div style={{ fontSize:12, color:"#888" }}>Due: {b.frequency === "annually" ? "Annually on Apr 1" : `Day ${b.due_day} of month`}</div>
                  {b.last_paid && <div style={{ fontSize:11, color:colors.green }}>Last paid: {b.last_paid}</div>}
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontWeight:800, fontSize:16, color:colors.dark }}>₹{b.amount.toLocaleString('en-IN')}</div>
                  <Btn size="sm" variant="success" style={{ marginTop:4 }}>Pay Now</Btn>
                </div>
              </div>
            </Card>
          ))}
          <Btn size="sm" variant="ghost" style={{ marginTop:8 }}>+ Add Bill</Btn>
        </div>
      )}

      {activeTab === "schedule" && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <div style={{ fontWeight:700, color:colors.dark }}>Task Schedule (Caretaker)</div>
            <Btn size="sm">+ Add Task</Btn>
          </div>
          {["🧹 Sweep all 3 floors","🫧 Mop ground floor","🚿 Clean bathrooms","🌿 Water garden plants","⚡ Upload meter reading","🍳 Wipe kitchen"].map((t,i) => (
            <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"white", borderRadius:12, padding:"12px 16px", marginBottom:6, border:"1.5px solid #f0f0f0" }}>
              <span style={{ fontSize:14, fontWeight:600 }}>{t}</span>
              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                <Badge color={colors.blue}>{i < 4 ? "Daily" : i === 4 ? "Daily" : "Daily"}</Badge>
                <button style={{ background:"none", border:"none", color:colors.red, cursor:"pointer" }}>✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── NOTIFICATIONS PANEL ─────────────────────────────────────────
const NotificationsPanel = ({ t }) => {
  const [notes] = useState([
    { id:"n1", type:"alert", title:"🔧 AC Unit - Floor 1 Service Due", body:"Service due in 21 days. Book now to avoid disruption.", created_at:"2026-03-10", is_read:false },
    { id:"n2", type:"reminder", title:"💳 WiFi Bill Due", body:"WiFi bill due in 1 day. Amount: ₹999", created_at:"2026-03-10", is_read:false },
    { id:"n3", type:"info", title:"📋 Tasks completed", body:"Ramesh completed 5/6 tasks today", created_at:"2026-03-09", is_read:true },
    { id:"n4", type:"alert", title:"🔥 Gas Cylinder 2 — Cannot Refill", body:"Must wait 18 more days before refilling cylinder 2", created_at:"2026-03-05", is_read:true },
  ]);

  const typeColor = { alert:colors.red, reminder:colors.orange, info:colors.blue, report:colors.purple };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h2 style={{ margin:0, fontFamily:"'Sora',sans-serif", fontSize:20 }}>🔔 {t.notifications}</h2>
        <Btn size="sm" variant="ghost">{t.markAllRead}</Btn>
      </div>
      {notes.map(n => (
        <Card key={n.id} style={{ padding:"14px 16px", marginBottom:8, borderLeft:`4px solid ${typeColor[n.type] || "#888"}`, opacity:n.is_read?0.6:1 }}>
          <div style={{ fontWeight:700, fontSize:14, color:colors.dark }}>{n.title}</div>
          <div style={{ fontSize:13, color:"#666", marginTop:4 }}>{n.body}</div>
          <div style={{ fontSize:11, color:"#bbb", marginTop:6 }}>{n.created_at}</div>
        </Card>
      ))}
    </div>
  );
};

// ─── OWNER DASHBOARD ─────────────────────────────────────────────
const OwnerDashboard = ({ t, onLogout }) => {
  const [activeNav, setActiveNav] = useState("dashboard");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const data = MOCK.dashboard;

  const navItems = [
    { key:"dashboard", icon:"🏠", label:t.dashboard },
    { key:"tasks", icon:"✅", label:t.tasks },
    { key:"expenses", icon:"💰", label:t.expenses },
    { key:"inventory", icon:"📦", label:t.inventory },
    { key:"settings", icon:"⚙️", label:t.settings },
  ];

  const MetricCard = ({ icon, label, value, sub, color, onClick }) => (
    <Card onClick={onClick} style={{ padding:"20px 22px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:0, right:0, width:70, height:70, borderRadius:"0 16px 0 70px", background:color+"18" }} />
      <div style={{ fontSize:24, marginBottom:6 }}>{icon}</div>
      <div style={{ fontSize:12, color:"#888", fontFamily:"'DM Sans',sans-serif", marginBottom:4 }}>{label}</div>
      <div style={{ fontSize:22, fontWeight:800, color:colors.dark, fontFamily:"'Sora',sans-serif" }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:"#aaa", marginTop:3 }}>{sub}</div>}
    </Card>
  );

  const renderDashboard = () => (
    <div>
      {/* Hero */}
      <div style={{ background:"linear-gradient(135deg,#1a1a2e,#0f3460)", borderRadius:20, padding:"24px 24px", marginBottom:20, color:"white", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:-30, right:-30, width:120, height:120, borderRadius:"50%", background:"rgba(255,255,255,0.05)" }} />
        <div style={{ fontSize:13, color:"rgba(255,255,255,0.6)", marginBottom:4 }}>{t.totalExpense} · March 2026</div>
        <div style={{ fontSize:38, fontWeight:800, fontFamily:"'Sora',sans-serif", letterSpacing:-1 }}>₹{data.totalThisMonth.toLocaleString('en-IN')}</div>
        <div style={{ display:"flex", gap:12, marginTop:12, flexWrap:"wrap" }}>
          <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:10, padding:"8px 14px", fontSize:12 }}>
            ✅ {data.taskSummary.done}/{data.taskSummary.total} tasks today
          </div>
          <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:10, padding:"8px 14px", fontSize:12 }}>
            🛒 {data.pendingShoppingRequests} pending requests
          </div>
        </div>
      </div>

      {/* Metric grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))", gap:12, marginBottom:20 }}>
        <MetricCard icon="⚡" label={t.electricityCost} value={`₹${data.expenses.electricity.toLocaleString('en-IN')}`} sub="387 units" color={colors.yellow} />
        <MetricCard icon="🛒" label={t.newPurchases} value={`₹${data.expenses.purchase.toLocaleString('en-IN')}`} sub={t.thisMonth} color={colors.blue} />
        <MetricCard icon="🔧" label={t.serviceRepairs} value={`₹${data.expenses.repair.toLocaleString('en-IN')}`} sub={t.thisMonth} color={colors.purple} />
        <MetricCard icon="👤" label={t.caretakerSalary} value="₹18,000" sub={t.thisMonth} color={colors.teal} />
        <MetricCard icon="📡" label={t.wifiBill} value={`₹${data.expenses.wifi.toLocaleString('en-IN')}`} color="#e91e63" />
        <MetricCard icon="🏘️" label={t.societyMaintenance} value={`₹${data.expenses.society_maintenance.toLocaleString('en-IN')}`} color={colors.orange} />
      </div>

      {/* Chart */}
      <Card style={{ padding:"20px", marginBottom:20 }}>
        <div style={{ fontWeight:800, fontSize:16, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:20 }}>📈 {t.yearlyExpenses}</div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data.yearlyData} barSize={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
            <XAxis dataKey="month" tick={{ fontSize:11, fill:"#999" }} />
            <YAxis tick={{ fontSize:10, fill:"#999" }} />
            <Tooltip formatter={v => `₹${v.toLocaleString('en-IN')}`} />
            <Legend wrapperStyle={{ fontSize:12 }} />
            <Bar dataKey="electricity" stackId="a" fill={colors.yellow} name="Electricity" />
            <Bar dataKey="groceries" stackId="a" fill={colors.blue} name="Groceries" />
            <Bar dataKey="repairs" stackId="a" fill={colors.purple} name="Repairs" />
            <Bar dataKey="purchases" stackId="a" fill={colors.teal} name="Purchases" />
            <Bar dataKey="salary" stackId="a" fill={colors.red} name="Salary" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Gas + Alerts grid */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:20 }}>
        <GasPanel t={t} gasStatus={data.gasStatus} />
        <Card style={{ padding:"18px 20px" }}>
          <div style={{ fontWeight:800, fontSize:14, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:14 }}>⚠️ {t.inventoryAlerts}</div>
          {data.inventoryAlerts.map(a => (
            <div key={a.id} style={{ background:"#fff3cd", borderRadius:10, padding:"10px 12px", marginBottom:8, fontSize:13 }}>
              <div style={{ fontWeight:700 }}>{a.name}</div>
              <div style={{ color:"#e67e22", fontSize:12 }}>Due: {a.next_service_date}</div>
            </div>
          ))}
        </Card>
      </div>

      {/* Caretaker performance */}
      {data.caretakerStats && <GamificationPanel t={t} stats={data.caretakerStats} />}
    </div>
  );

  const renderTasks = () => (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h2 style={{ margin:0, fontFamily:"'Sora',sans-serif", fontSize:20 }}>✅ {t.tasks}</h2>
        <Btn size="sm" variant="ghost" onClick={() => setShowCalendar(true)}>📅 {t.calendar}</Btn>
      </div>
      
      {/* Leave controls */}
      <Card style={{ padding:"14px 16px", marginBottom:16, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div>
          <div style={{ fontWeight:700, fontSize:14 }}>Caretaker Leave Management</div>
          <div style={{ fontSize:12, color:"#888", marginTop:2 }}>Mark leave days from owner side</div>
        </div>
        <Btn size="sm" variant="ghost">🏖️ {t.markLeave}</Btn>
      </Card>

      {MOCK.tasks.map(task => (
        <Card key={task.id} style={{ padding:"14px 16px", marginBottom:8 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:task.status==='done'?"#e8f8f1":"#f5f5f5", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>
                {task.status==='done'?'✅':'⏳'}
              </div>
              <div>
                <div style={{ fontWeight:700, fontSize:14 }}>{task.task_name_en}</div>
                <div style={{ fontSize:12, color:"#888" }}>{task.task_name_mr}</div>
              </div>
            </div>
            <Badge color={task.status==='done'?colors.green:colors.orange}>{task.status}</Badge>
          </div>
          {task.status === 'done' && (
            <div style={{ marginTop:10, display:"flex", gap:8 }}>
              <div style={{ background:"#e8f8f1", borderRadius:8, padding:"6px 12px", fontSize:12, color:colors.green, fontWeight:700 }}>
                📷 Proof uploaded
              </div>
            </div>
          )}
          {task.proof_urls && (
            <div style={{ marginTop:8, fontSize:11, color:"#aaa" }}>Photo proofs on file</div>
          )}
        </Card>
      ))}

      {showCalendar && (
        <CalendarView t={t} tasks={{}} onClose={() => setShowCalendar(false)} />
      )}
    </div>
  );

  const renderExpenses = () => (
    <div>
      <h2 style={{ fontFamily:"'Sora',sans-serif", fontSize:20, marginBottom:16 }}>💰 {t.expenses}</h2>
      {[
        { date:"Mar 11", cat:"repair", desc:"AC servicing - Floor 2", amount:1800, bill:"📋" },
        { date:"Mar 10", cat:"grocery", desc:"Monthly groceries", amount:5100, bill:"📄" },
        { date:"Mar 08", cat:"purchase", desc:"Garden hose", amount:780, bill:"📄" },
        { date:"Mar 05", cat:"wifi", desc:"WiFi bill - March", amount:999, bill:"📄" },
        { date:"Mar 01", cat:"salary", desc:"Caretaker salary - March", amount:18000, bill:null },
      ].map((e,i) => (
        <Card key={i} style={{ padding:"14px 16px", marginBottom:8, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ display:"flex", gap:12, alignItems:"center" }}>
            <div style={{ fontSize:22 }}>{e.bill || "💸"}</div>
            <div>
              <div style={{ fontWeight:700, fontSize:14 }}>{e.desc}</div>
              <div style={{ fontSize:12, color:"#888" }}>{e.date} · {e.cat}</div>
            </div>
          </div>
          <div style={{ fontWeight:800, fontSize:16, color:colors.dark }}>₹{e.amount.toLocaleString('en-IN')}</div>
        </Card>
      ))}
      <Btn variant="primary" style={{ width:"100%", marginTop:12 }}>+ Add Expense</Btn>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:colors.bg }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;700;800&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>
      
      {/* Top bar */}
      <div style={{ background:"white", padding:"14px 20px", display:"flex", justifyContent:"space-between", alignItems:"center", boxShadow:"0 1px 0 #f0f0f0", position:"sticky", top:0, zIndex:10 }}>
        <div>
          <div style={{ fontSize:16, fontWeight:800, color:colors.dark, fontFamily:"'Sora',sans-serif" }}>🏡 {t.appTitle}</div>
          <div style={{ fontSize:11, color:"#aaa" }}>Owner · March 2026</div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={() => setShowNotifications(s => !s)} style={{ background:"#f0f4ff", border:"none", borderRadius:10, padding:"8px 12px", cursor:"pointer", fontSize:16, position:"relative" }}>
            🔔 <span style={{ position:"absolute", top:4, right:4, width:8, height:8, background:colors.red, borderRadius:"50%", display:"block" }} />
          </button>
          <button onClick={onLogout} style={{ background:"#fff0f0", border:"none", borderRadius:10, padding:"8px 14px", cursor:"pointer", color:colors.red, fontWeight:700, fontSize:12, fontFamily:"'DM Sans',sans-serif" }}>{t.logout}</button>
        </div>
      </div>

      {/* Nav */}
      <div style={{ background:"white", display:"flex", borderBottom:"1px solid #f0f0f0", overflowX:"auto" }}>
        {navItems.map(n => (
          <button key={n.key} onClick={() => setActiveNav(n.key)} style={{
            padding:"12px 18px", border:"none", background:"none", cursor:"pointer",
            fontSize:13, fontWeight:600, color:activeNav===n.key?colors.primary:"#888",
            borderBottom:activeNav===n.key?`2.5px solid ${colors.primary}`:"2.5px solid transparent",
            fontFamily:"'DM Sans',sans-serif", whiteSpace:"nowrap"
          }}>{n.icon} {n.label}</button>
        ))}
      </div>

      <div style={{ padding:"20px", maxWidth:960, margin:"0 auto" }}>
        {activeNav === "dashboard" && renderDashboard()}
        {activeNav === "tasks" && renderTasks()}
        {activeNav === "expenses" && renderExpenses()}
        {activeNav === "inventory" && <InventoryPanel t={t} items={MOCK.inventory} isOwner={true} />}
        {activeNav === "settings" && (
          <div>
            <SettingsPanel t={t} lang="en" />
            <div style={{ marginTop:20 }}><ShoppingPanel t={t} requests={MOCK.shopping} isOwner={true} /></div>
            <div style={{ marginTop:20 }}><DiscardPanel t={t} /></div>
          </div>
        )}
      </div>

      {showNotifications && (
        <div style={{ position:"fixed", top:64, right:20, width:360, background:"white", borderRadius:16, boxShadow:"0 8px 40px rgba(0,0,0,0.2)", zIndex:200, maxHeight:"80vh", overflowY:"auto", border:"1.5px solid #f0f0f0" }}>
          <div style={{ padding:"16px 20px", borderBottom:"1px solid #f0f0f0", fontWeight:800, fontSize:14, fontFamily:"'Sora',sans-serif", display:"flex", justifyContent:"space-between" }}>
            🔔 Notifications <button onClick={() => setShowNotifications(false)} style={{ background:"none", border:"none", cursor:"pointer", color:"#999" }}>✕</button>
          </div>
          <div style={{ padding:12 }}>
            <NotificationsPanel t={t} />
          </div>
        </div>
      )}
    </div>
  );
};

// ─── CARETAKER DASHBOARD ─────────────────────────────────────────
const CaretakerDashboard = ({ t, onLogout }) => {
  const [tasks, setTasks] = useState(MOCK.tasks);
  const [modal, setModal] = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState("");

  const doneCount = tasks.filter(t => t.status === 'done').length;
  const totalCount = tasks.length;
  const stats = MOCK.dashboard.caretakerStats;

  const actions = [
    { icon:"⚡", label:t.uploadMeter, color:"#f39c12", bg:"#fef9e7" },
    { icon:"🧾", label:t.uploadExpense, color:colors.purple, bg:"#f4ecf7" },
    { icon:"📦", label:t.inventoryUsed, color:colors.orange, bg:"#fef0e7" },
    { icon:"🔧", label:t.reportIssue, color:colors.red, bg:"#fdedec" },
    { icon:"🌿", label:t.gardenPhoto, color:colors.teal, bg:"#e8f8f5" },
    { icon:"🗑️", label:t.discardItem, color:"#666", bg:"#f5f5f5" },
    { icon:"🛒", label:t.shoppingList, color:colors.blue, bg:"#ebf5fb" },
    { icon:"📋", label:t.register, color:"#795548", bg:"#f3ede8" },
  ];

  const completeTask = (id) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status:"done" } : t));
    setToast("✅ Task marked as done!");
    setTimeout(() => setToast(""), 2500);
  };

  return (
    <div style={{ minHeight:"100vh", background:"#f0f4ff", maxWidth:500, margin:"0 auto", fontFamily:"'DM Sans',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;700;800&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#1a1a2e,#0f3460)", padding:"24px 20px 20px", color:"white" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div>
            <div style={{ fontSize:13, color:"rgba(255,255,255,0.6)" }}>{t.goodMorning}</div>
            <div style={{ fontSize:24, fontWeight:800, fontFamily:"'Sora',sans-serif" }}>{t.caretakerName} 👋</div>
          </div>
          <button onClick={onLogout} style={{ background:"rgba(255,255,255,0.15)", border:"none", borderRadius:10, padding:"8px 14px", cursor:"pointer", color:"white", fontWeight:700, fontSize:12 }}>{t.logout}</button>
        </div>
        
        {/* Progress ring */}
        <div style={{ marginTop:16, background:"rgba(255,255,255,0.1)", borderRadius:14, padding:"14px 18px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:28, fontWeight:800, fontFamily:"'Sora',sans-serif" }}>{doneCount}/{totalCount}</div>
            <div style={{ fontSize:13, color:"rgba(255,255,255,0.7)" }}>{t.tasksDone}</div>
            <div style={{ marginTop:8, fontSize:13, color:"rgba(255,255,255,0.7)" }}>🔥 {stats?.current_streak || 0} day streak</div>
          </div>
          <div style={{ width:72, height:72, position:"relative" }}>
            <svg viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#2ecc71" strokeWidth="3"
                strokeDasharray={`${totalCount>0?(doneCount/totalCount)*100:0} 100`}
                strokeLinecap="round" transform="rotate(-90 18 18)" />
            </svg>
            <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:800, color:"white" }}>
              {totalCount>0?Math.round((doneCount/totalCount)*100):0}%
            </div>
          </div>
        </div>
      </div>

      {/* Tab nav */}
      <div style={{ background:"white", display:"flex", borderBottom:"1px solid #f0f0f0" }}>
        {[
          { key:"home", label:"🏠 Home" },
          { key:"tasks", label:`✅ ${t.todayTasks}` },
          { key:"items", label:`📦 ${t.newItems}` },
          { key:"shopping", label:`🛒 ${t.shoppingList}` },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            flex:1, padding:"12px 6px", border:"none", background:"none", cursor:"pointer",
            fontSize:11, fontWeight:700, color:activeTab===tab.key?colors.primary:"#888",
            borderBottom:activeTab===tab.key?`2.5px solid ${colors.primary}`:"2.5px solid transparent",
            whiteSpace:"nowrap"
          }}>{tab.label}</button>
        ))}
      </div>

      <div style={{ padding:"16px" }}>
        {activeTab === "home" && (
          <>
            {/* XP Bar */}
            <div style={{ background:"white", borderRadius:14, padding:"12px 16px", marginBottom:14 }}>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#888", marginBottom:6 }}>
                <span>⭐ Level {Math.floor((stats?.xp_points||0)/100)+1}</span>
                <span>{stats?.xp_points || 0} XP</span>
              </div>
              <div style={{ background:"#f0f0f0", borderRadius:6, height:8 }}>
                <div style={{ background:"linear-gradient(90deg,#f39c12,#e67e22)", height:8, borderRadius:6, width:`${((stats?.xp_points||0)%100)}%` }} />
              </div>
              {stats?.badges?.length > 0 && (
                <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
                  {stats.badges.map((b,i) => <span key={i} style={{ fontSize:13 }}>{b}</span>)}
                </div>
              )}
            </div>

            {/* Quick actions grid */}
            <div style={{ fontWeight:800, fontSize:14, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:12 }}>{t.chooseTask}</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              {actions.map((a,i) => (
                <button key={i} onClick={() => setModal(a)} style={{
                  background:a.bg, border:`2px solid ${a.color}22`, borderRadius:18,
                  padding:"20px 14px", cursor:"pointer", textAlign:"center", transition:"all 0.2s"
                }}>
                  <div style={{ fontSize:30, marginBottom:6 }}>{a.icon}</div>
                  <div style={{ fontSize:13, fontWeight:800, color:a.color, fontFamily:"'Sora',sans-serif" }}>{a.label}</div>
                  <div style={{ fontSize:10, color:a.color+"99", marginTop:2 }}>{t.tapToStart}</div>
                </button>
              ))}
            </div>
            
            {/* Calendar button */}
            <button onClick={() => setShowCalendar(true)} style={{ width:"100%", marginTop:14, background:"white", border:`2px solid ${colors.primary}`, borderRadius:14, padding:"14px", cursor:"pointer", color:colors.primary, fontWeight:800, fontSize:14, fontFamily:"'Sora',sans-serif" }}>
              📅 {t.monthView} — {t.calendar}
            </button>
          </>
        )}

        {activeTab === "tasks" && (
          <div>
            <div style={{ fontWeight:800, fontSize:16, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:14 }}>{t.todayTasks}</div>
            {tasks.map((task) => (
              <div key={task.id} style={{ background:"white", borderRadius:16, padding:"16px", marginBottom:10, boxShadow:"0 2px 8px rgba(0,0,0,0.05)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <div onClick={() => task.status !== 'done' && completeTask(task.id)}
                    style={{ width:32, height:32, borderRadius:10, border:task.status==='done'?"none":"2px solid #ddd",
                    background:task.status==='done'?colors.green:"white", display:"flex", alignItems:"center", justifyContent:"center",
                    cursor:task.status!=='done'?"pointer":"default", flexShrink:0, transition:"all 0.2s" }}>
                    {task.status==='done' && <span style={{ color:"white", fontWeight:800, fontSize:14 }}>✓</span>}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:15, color:task.status==='done'?"#aaa":colors.dark, textDecoration:task.status==='done'?"line-through":"none" }}>
                      {task.task_name_mr || task.task_name_en}
                    </div>
                    <div style={{ fontSize:12, color:"#bbb" }}>{task.task_name_en}</div>
                  </div>
                  {task.status === 'pending' && (
                    <button onClick={() => setModal({ icon:"📷", label:task.task_name_mr||task.task_name_en })} style={{
                      background:colors.primary, border:"none", borderRadius:10, padding:"8px 14px",
                      color:"white", fontWeight:700, fontSize:12, cursor:"pointer"
                    }}>📷 {t.uploadPhoto}</button>
                  )}
                  {task.status === 'done' && <Badge color={colors.green}>{t.done}</Badge>}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "items" && (
          <div>
            <div style={{ fontWeight:800, fontSize:16, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:14 }}>📦 {t.newItems}</div>
            <InventoryPanel t={t} items={MOCK.inventory} isOwner={false} />
            <div style={{ marginTop:20 }}>
              <div style={{ fontWeight:800, fontSize:16, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:14 }}>📋 {t.register}</div>
              <div style={{ background:"white", borderRadius:14, padding:20, textAlign:"center", color:"#aaa", border:"2px dashed #e0e0e0", cursor:"pointer" }}
                onClick={() => setModal({ icon:"📋", label:t.register })}>
                <div style={{ fontSize:32 }}>+</div>
                <div style={{ fontSize:14, fontWeight:700, marginTop:4 }}>Add Daily Register Entry</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "shopping" && <ShoppingPanel t={t} requests={MOCK.shopping} isOwner={false} />}
      </div>

      {/* Action modal */}
      {modal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:200, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
          <div style={{ background:"white", borderRadius:"24px 24px 0 0", padding:"28px 24px 40px", width:"100%", maxWidth:480 }}>
            {submitted ? (
              <div style={{ textAlign:"center", padding:"20px 0" }}>
                <div style={{ fontSize:60, marginBottom:12 }}>✅</div>
                <div style={{ fontSize:20, fontWeight:800, color:colors.green, fontFamily:"'Sora',sans-serif" }}>{t.success}</div>
                <Btn style={{ marginTop:20, width:"100%" }} onClick={() => { setSubmitted(false); setModal(null); }}>Close</Btn>
              </div>
            ) : (
              <>
                <div style={{ fontSize:36, textAlign:"center", marginBottom:6 }}>{modal.icon}</div>
                <h3 style={{ textAlign:"center", fontSize:18, fontWeight:800, color:colors.dark, fontFamily:"'Sora',sans-serif", marginBottom:20 }}>{modal.label}</h3>
                <div style={{ background:"#f8f8f8", borderRadius:14, padding:20, textAlign:"center", cursor:"pointer", border:"2px dashed #ddd", marginBottom:12 }}>
                  <div style={{ fontSize:32 }}>📷</div>
                  <div style={{ fontSize:14, color:"#666", fontWeight:600, marginTop:6 }}>{t.uploadPhoto}</div>
                </div>
                <div style={{ background:"#f8f8f8", borderRadius:14, padding:16, textAlign:"center", cursor:"pointer", border:"2px dashed #ddd", marginBottom:12 }}>
                  <div style={{ fontSize:28 }}>🎙️</div>
                  <div style={{ fontSize:13, color:"#666", fontWeight:600, marginTop:4 }}>{t.recordVoice}</div>
                </div>
                <textarea placeholder={t.addNote} style={{ width:"100%", borderRadius:12, border:"2px solid #e0e0e0", padding:"12px", fontSize:14, fontFamily:"'DM Sans',sans-serif", resize:"none", height:64, boxSizing:"border-box", outline:"none" }} />
                <div style={{ display:"flex", gap:10, marginTop:14 }}>
                  <Btn variant="light" onClick={() => setModal(null)} style={{ flex:1 }}>{t.cancel}</Btn>
                  <Btn variant="success" onClick={() => { setSubmitted(true); }} style={{ flex:2 }}>{t.submit} ✓</Btn>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showCalendar && <CalendarView t={t} tasks={{}} onClose={() => setShowCalendar(false)} />}
      <Toast msg={toast} onClose={() => setToast("")} />
    </div>
  );
};

// ─── LOGIN ─────────────────────────────────────────────────────────
const LoginScreen = ({ t, onToggleLang, onLogin }) => {
  const [role, setRole] = useState("owner");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");

  const handleLogin = () => {
    if (pw.length >= 3) { onLogin(role); }
    else { setErr("Password must be at least 3 characters"); setTimeout(() => setErr(""), 2000); }
  };

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(160deg,#0f3460 0%,#1a1a2e 60%,#16213e 100%)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;700;800&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>
      <div style={{ background:"white", borderRadius:28, padding:"40px 32px", width:"100%", maxWidth:400, boxShadow:"0 40px 80px rgba(0,0,0,0.4)", position:"relative" }}>
        <button onClick={onToggleLang} style={{ position:"absolute", top:20, right:20, background:"#f0f4ff", border:"none", borderRadius:10, padding:"6px 14px", cursor:"pointer", fontWeight:700, fontSize:13, color:colors.primary, fontFamily:"'DM Sans',sans-serif" }}>{t.switchLang}</button>
        
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ fontSize:44, marginBottom:10 }}>🏡</div>
          <div style={{ fontSize:24, fontWeight:800, color:colors.dark, fontFamily:"'Sora',sans-serif" }}>{t.appTitle}</div>
        </div>

        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:13, color:"#888", marginBottom:10, fontWeight:600, fontFamily:"'DM Sans',sans-serif" }}>{t.loginAs}</div>
          <div style={{ display:"flex", gap:10 }}>
            {["owner","caretaker"].map(r => (
              <button key={r} onClick={() => setRole(r)} style={{
                flex:1, padding:"14px 10px", borderRadius:14, cursor:"pointer", fontWeight:700, fontSize:14,
                border:role===r?`2.5px solid ${colors.primary}`:"2px solid #e8e8e8",
                background:role===r?"#eff6ff":"white", color:role===r?colors.primary:"#888",
                fontFamily:"'DM Sans',sans-serif", transition:"all 0.2s"
              }}>{r==="owner"?"👑 ":"🔑 "}{r==="owner"?t.ownerLogin:t.caretakerLogin}</button>
            ))}
          </div>
        </div>

        <Input label={t.password} type="password" value={pw} onChange={setPw} placeholder={t.enterPassword} />
        {err && <div style={{ color:colors.red, fontSize:13, marginTop:-10, marginBottom:10 }}>{err}</div>}

        <button onClick={handleLogin} style={{ width:"100%", padding:"16px", borderRadius:14, border:"none", background:`linear-gradient(135deg,${colors.primary},#1d4ed8)`, color:"white", fontSize:15, fontWeight:800, cursor:"pointer", fontFamily:"'Sora',sans-serif", boxShadow:`0 6px 20px ${colors.primary}40` }}>
          {t.signIn}
        </button>
        <div style={{ textAlign:"center", marginTop:14, fontSize:12, color:"#ccc" }}>
          {role==="owner"?"Password hint: admin123":"Password hint: care123"}
        </div>
      </div>
    </div>
  );
};

// ─── ROOT APP ─────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState("en");
  const [user, setUser] = useState(null);
  const t = T[lang];

  return (
    <>
      <style>{`* { box-sizing:border-box; margin:0; padding:0; } body { margin:0; }`}</style>
      {!user && <LoginScreen t={t} onToggleLang={() => setLang(l => l==="en"?"mr":"en")} onLogin={role => setUser(role)} />}
      {user === "owner" && (
        <div style={{ position:"relative" }}>
          <button onClick={() => setLang(l => l==="en"?"mr":"en")} style={{ position:"fixed", bottom:24, right:20, zIndex:100, background:colors.dark, color:"white", border:"none", borderRadius:50, padding:"10px 18px", cursor:"pointer", fontWeight:700, fontSize:13, boxShadow:"0 4px 16px rgba(0,0,0,0.3)", fontFamily:"'DM Sans',sans-serif" }}>{t.switchLang}</button>
          <OwnerDashboard t={t} onLogout={() => setUser(null)} />
        </div>
      )}
      {user === "caretaker" && (
        <div style={{ position:"relative" }}>
          <button onClick={() => setLang(l => l==="en"?"mr":"en")} style={{ position:"fixed", bottom:24, right:20, zIndex:100, background:colors.dark, color:"white", border:"none", borderRadius:50, padding:"10px 18px", cursor:"pointer", fontWeight:700, fontSize:13, boxShadow:"0 4px 16px rgba(0,0,0,0.3)", fontFamily:"'DM Sans',sans-serif" }}>{t.switchLang}</button>
          <CaretakerDashboard t={t} onLogout={() => setUser(null)} />
        </div>
      )}
    </>
  );
}
