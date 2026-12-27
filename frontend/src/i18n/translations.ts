export type Lang = "en" | "hi" | "mr";

export const TRANSLATIONS: Record<
  Lang,
  {
    brand: string;
    subtitle: string;
    backDashboard: string;
    heroTitle: string;
    heroDesc: string;
    waterSourceId: string;
    availableWater: string;
    minShareFloor: string;
    criticalityWeight: string;
    debtWeight: string;
    smallFarmerBonus: string;
    runAllocation: string;
    running: string;
    runSimulation: string;
    distributionTitle: string;
    demand: string;
    minShare: string;
    priorityShare: string;
    simulationTitle: string;
    simulationDesc: string;
    supply: string;
    criticalCrops: string;
    equalSharing: string;
    jalsetu: string;
    avgSatisfaction: string;
    litres: string;
  }
> = {
  en: {
    brand: "FlowMitra",
    subtitle: "Fair & Transparent Water Allocation",
    backDashboard: "Dashboard",
    heroTitle: "Smart Water Sharing for Every Farmer",
    heroDesc:
      "Every plot gets a guaranteed minimum share, critical crops are protected first, and past water debt is automatically balanced.",
    waterSourceId: "Canal / Well ID",
    availableWater: "Available Water (Litres)",
    minShareFloor: "Minimum Share (%)",
    criticalityWeight: "Crop Urgency Weight",
    debtWeight: "Water Debt Weight",
    smallFarmerBonus: "Small Farmer Bonus (≤ 2 acres)",
    runAllocation: "Calculate Fair Water Share",
    running: "Calculating...",
    runSimulation: "Compare Equal vs. FlowMitra",
    distributionTitle: "Water Distribution Among Farmers",
    demand: "Demand",
    minShare: "Guaranteed Min",
    priorityShare: "Priority Share",
    simulationTitle: "What-If Simulation: Equal Sharing vs. FlowMitra",
    simulationDesc:
      "See how FlowMitra protects critical crops better than equal sharing when water is scarce.",
    supply: "Water Supply",
    criticalCrops: "Critical Crops Saved",
    equalSharing: "Equal Sharing",
    jalsetu: "FlowMitra",
    avgSatisfaction: "Average Satisfaction",
    litres: "L",
  },
  hi: {
    brand: "फ्लोमित्र",
    subtitle: "निष्पक्ष और पारदर्शी जल वितरण",
    backDashboard: "डैशबोर्ड",
    heroTitle: "हर किसान के लिए स्मार्ट जल वितरण",
    heroDesc:
      "हर खेत को न्यूनतम पानी की गारंटी मिलती है, ज़रूरतमंद फसलों को प्राथमिकता दी जाती है और पिछला जल बकाया संतुलित किया जाता है।",
    waterSourceId: "नहर / कुआँ आईडी",
    availableWater: "उपलब्ध पानी (लीटर)",
    minShareFloor: "न्यूनतम हिस्सा (%)",
    criticalityWeight: "फसल आवश्यकता महत्व",
    debtWeight: "जल बकाया महत्व",
    smallFarmerBonus: "छोटे किसान बोनस (≤ 2 एकड़)",
    runAllocation: "निष्पक्ष जल हिस्सा निकालें",
    running: "गणना हो रही है...",
    runSimulation: "बराबरी बनाम फ्लोमित्र तुलना",
    distributionTitle: "किसानों के बीच जल वितरण",
    demand: "मांग",
    minShare: "न्यूनतम गारंटी",
    priorityShare: "प्राथमिकता हिस्सा",
    simulationTitle: "तुलना: बराबर वितरण बनाम फ्लोमित्र",
    simulationDesc:
      "देखें कि पानी कम होने पर फ्लोमित्र महत्वपूर्ण फसलों को कैसे बेहतर बचाता है।",
    supply: "पानी की उपलब्धता",
    criticalCrops: "महत्वपूर्ण फसल सुरक्षा",
    equalSharing: "बराबर वितरण",
    jalsetu: "फ्लोमित्र",
    avgSatisfaction: "औसत संतुष्टि",
    litres: "ली.",
  },
  mr: {
    brand: "फ्लोमित्र",
    subtitle: "न्याय्य आणि पारदर्शक पाणी वाटप",
    backDashboard: "डॅशबोर्ड",
    heroTitle: "प्रत्येक शेतकऱ्यासाठी स्मार्ट पाणी वाटप",
    heroDesc:
      "प्रत्येक शेताला किमान पाण्याची हमी मिळते, गरजू पिकांना प्राधान्य दिले जाते आणि मागील पाण्याची तूट भरून काढली जाते.",
    waterSourceId: "कालवा / विहीर आयडी",
    availableWater: "उपलब्ध पाणी (लिटर)",
    minShareFloor: "किमान वाटा (%)",
    criticalityWeight: "पीक निकड महत्त्व",
    debtWeight: "पाणी थकबाकी महत्त्व",
    smallFarmerBonus: "लहान शेतकरी बोनस (≤ 2 एकर)",
    runAllocation: "न्याय्य पाणी वाटा काढा",
    running: "गणना सुरू आहे...",
    runSimulation: "समान वाटप विरुद्ध फ्लोमित्र तुलना",
    distributionTitle: "शेतकऱ्यांमधील पाणी वाटप",
    demand: "मागणी",
    minShare: "किमान हमी",
    priorityShare: "प्राधान्य वाटा",
    simulationTitle: "तुलना: समान वाटप विरुद्ध फ्लोमित्र",
    simulationDesc:
      "पाणी कमी असताना फ्लोमित्र महत्त्वाच्या पिकांचे संरक्षण कसे करते ते पहा.",
    supply: "पाणी पुरवठा",
    criticalCrops: "महत्त्वाची पिके सुरक्षित",
    equalSharing: "समान वाटप",
    jalsetu: "फ्लोमित्र",
    avgSatisfaction: "सरासरी समाधान",
    litres: "लि.",
  },
};

export const PAGE_TEXT: Record<
  Lang,
  {
    myPlots: string;
    waterSources: string;
    complaints: string;
    changeRequests: string;
    addPlot: string;
    cancel: string;
    scheduleTitle: string;
    scheduleSub: string;
    voiceAssistant: string;
    requestChange: string;
    totalTurns: string;
    awaitingConfirm: string;
    totalAllocated: string;
    votingTitle: string;
    votingSub: string;
    proposeRule: string;
    closeProposal: string;
    communityProposals: string;
    votesCast: string;
    openForVoting: string;
    chooseSource: string;
    chooseSourceSub: string;
    loadProposals: string;
    welcome: string;
    communityWaterSources: string;
    myComplaints: string;
    myChangeRequests: string;
    upcomingTurns: string;
    upcomingTurnsSub: string;
    noTurnsTitle: string;
    noTurnsSub: string;
    communityProposalsHeading: string;
    communityProposalsSub: string;
    noProposalsTitle: string;
    noProposalsSub: string;
    createFirstProposal: string;
    submitComplaint: string;
    noComplaints: string;
    requestScheduleChange: string;
    noChangeRequests: string;
    communityDecisionsBadge: string;
    waterSourceBadge: string;
    farmerPortalBadge: string;
    addWaterSource: string;
    noWaterSources: string;
  }
> = {
  en: {
    myPlots: "My Plots",
    waterSources: "Water Sources",
    complaints: "Complaints",
    changeRequests: "Change Requests",
    addPlot: "+ Add Plot",
    cancel: "Cancel",
    scheduleTitle: "Your water, your schedule.",
    scheduleSub: "Keep track of your shared water turns and manage your irrigation plans.",
    voiceAssistant: "Voice assistant",
    requestChange: "Request a change",
    totalTurns: "Total irrigation turns",
    awaitingConfirm: "Awaiting confirmation",
    totalAllocated: "Total allocated water",
    votingTitle: "Better water sharing, together.",
    votingSub: "Discuss and vote on transparent water-sharing rules for your shared canal, well or water source.",
    proposeRule: "Propose a rule",
    closeProposal: "Close proposal",
    communityProposals: "Community proposals",
    votesCast: "Votes cast",
    openForVoting: "Open for voting",
    chooseSource: "Choose your community water source",
    chooseSourceSub: "Load proposals associated with a specific source.",
    loadProposals: "Load proposals",
    welcome: "Welcome",
    communityWaterSources: "Community Water Sources",
    myComplaints: "My Complaints",
    myChangeRequests: "My Change Requests",
    upcomingTurns: "Upcoming & previous turns",
    upcomingTurnsSub: "Your assigned irrigation slots and water allocation.",
    noTurnsTitle: "No irrigation turns scheduled yet",
    noTurnsSub: "Your coordinator is preparing the schedule. Your assigned time, plot and water share will appear here after it is reviewed and published.",
    communityProposalsHeading: "Community proposals",
    communityProposalsSub: "Review the ideas and make your voice count.",
    noProposalsTitle: "No proposals for this water source yet",
    noProposalsSub: "Be the first to suggest a water-sharing rule. Your proposal will be visible to other farmers in this community.",
    createFirstProposal: "Create first proposal",
    submitComplaint: "+ Submit Complaint",
    noComplaints: "No complaints submitted yet. Facing an issue with your water supply? You can report it here!",
    requestScheduleChange: "+ Request Schedule Change",
    noChangeRequests: "No change requests yet. Need to modify your irrigation schedule? Submit a request here!",
    communityDecisionsBadge: "COMMUNITY DECISIONS",
    waterSourceBadge: "WATER SOURCE",
    farmerPortalBadge: "FARMER IRRIGATION PORTAL",
    addWaterSource: "+ Add Water Source",
    noWaterSources: "No water sources added yet. Add your first water source to get started!",
  },
  hi: {
    myPlots: "मेरे खेत",
    waterSources: "जल स्रोत",
    complaints: "शिकायतें",
    changeRequests: "बदलाव अनुरोध",
    addPlot: "+ खेत जोड़ें",
    cancel: "रद्द करें",
    scheduleTitle: "आपका पानी, आपका समय।",
    scheduleSub: "अपनी साझा सिंचाई बारी और जल आवंटन का विवरण देखें।",
    voiceAssistant: "वॉइस सहायक",
    requestChange: "बदलाव का अनुरोध",
    totalTurns: "कुल सिंचाई बारी",
    awaitingConfirm: "पुष्टि बाकी",
    totalAllocated: "कुल आवंटित पानी",
    votingTitle: "बेहतर जल वितरण, सबके साथ।",
    votingSub: "अपनी साझा नहर या कुएं के जल-वितरण नियमों पर चर्चा और मतदान करें।",
    proposeRule: "नियम प्रस्तावित करें",
    closeProposal: "प्रस्ताव बंद करें",
    communityProposals: "सामुदायिक प्रस्ताव",
    votesCast: "डाले गए वोट",
    openForVoting: "मतदान के लिए खुला",
    chooseSource: "अपना सामुदायिक जल स्रोत चुनें",
    chooseSourceSub: "किसी विशिष्ट स्रोत से जुड़े प्रस्ताव लोड करें।",
    loadProposals: "प्रस्ताव लोड करें",
    welcome: "स्वागत है",
    communityWaterSources: "सामुदायिक जल स्रोत",
    myComplaints: "मेरी शिकायतें",
    myChangeRequests: "मेरे बदलाव अनुरोध",
    upcomingTurns: "आगामी और पिछली बारी",
    upcomingTurnsSub: "आपके निर्धारित सिंचाई समय और जल आवंटन।",
    noTurnsTitle: "अभी तक कोई सिंचाई बारी निर्धारित नहीं है",
    noTurnsSub: "आपका समन्वयक समय-सारणी तैयार कर रहा है। समीक्षा और प्रकाशन के बाद आपका समय, खेत और जल हिस्सा यहाँ दिखेगा।",
    communityProposalsHeading: "सामुदायिक प्रस्ताव",
    communityProposalsSub: "विचारों की समीक्षा करें और अपना वोट दें।",
    noProposalsTitle: "इस जल स्रोत के लिए अभी कोई प्रस्ताव नहीं है",
    noProposalsSub: "जल-वितरण नियम सुझाने वाले पहले व्यक्ति बनें। आपका प्रस्ताव समुदाय के अन्य किसानों को दिखेगा।",
    createFirstProposal: "पहला प्रस्ताव बनाएं",
    submitComplaint: "+ शिकायत दर्ज करें",
    noComplaints: "अभी तक कोई शिकायत दर्ज नहीं है। पानी की आपूर्ति में समस्या है? यहाँ रिपोर्ट करें!",
    requestScheduleChange: "+ समय बदलाव अनुरोध",
    noChangeRequests: "अभी तक कोई बदलाव अनुरोध नहीं है। सिंचाई का समय बदलना है? यहाँ अनुरोध करें!",
    communityDecisionsBadge: "सामुदायिक निर्णय",
    waterSourceBadge: "जल स्रोत",
    farmerPortalBadge: "किसान सिंचाई पोर्टल",
    addWaterSource: "+ जल स्रोत जोड़ें",
    noWaterSources: "अभी तक कोई जल स्रोत नहीं जोड़ा गया है। शुरू करने के लिए अपना पहला जल स्रोत जोड़ें!",
  },
  mr: {
    myPlots: "माझी शेते",
    waterSources: "पाणी स्रोत",
    complaints: "तक्रारी",
    changeRequests: "बदल विनंत्या",
    addPlot: "+ शेत जोडा",
    cancel: "रद्द करा",
    scheduleTitle: "तुमचे पाणी, तुमचे वेळापत्रक.",
    scheduleSub: "तुमच्या सिंचन पाळ्या आणि पाणी वाटपाचा मागोवा ठेवा.",
    voiceAssistant: "व्हॉइस सहाय्यक",
    requestChange: "बदल विनंती",
    totalTurns: "एकूण सिंचन पाळ्या",
    awaitingConfirm: "पुष्टी बाकी",
    totalAllocated: "एकूण वाटप केलेले पाणी",
    votingTitle: "चांगले पाणी वाटप, एकत्रितपणे.",
    votingSub: "तुमच्या सामायिक कालव्याच्या किंवा विहिरीच्या पाणी-वाटप नियमांवर चर्चा आणि मतदान करा.",
    proposeRule: "नियम सुचवा",
    closeProposal: "प्रस्ताव बंद करा",
    communityProposals: "सामुदायिक प्रस्ताव",
    votesCast: "झालेली मते",
    openForVoting: "मतदानासाठी खुले",
    chooseSource: "तुमचा सामुदायिक पाणी स्रोत निवडा",
    chooseSourceSub: "विशिष्ट स्रोताशी संबंधित प्रस्ताव लोड करा.",
    loadProposals: "प्रस्ताव लोड करा",
    welcome: "स्वागत आहे",
    communityWaterSources: "सामुदायिक पाणी स्रोत",
    myComplaints: "माझ्या तक्रारी",
    myChangeRequests: "माझ्या बदल विनंत्या",
    upcomingTurns: "येणाऱ्या आणि मागील पाळ्या",
    upcomingTurnsSub: "तुमच्या नेमलेल्या सिंचन वेळा आणि पाणी वाटप.",
    noTurnsTitle: "अद्याप कोणत्याही सिंचन पाळ्या निश्चित केलेल्या नाहीत",
    noTurnsSub: "तुमचे समन्वयक वेळापत्रक तयार करत आहेत. तपासणी आणि प्रसिद्धीनंतर तुमची वेळ, शेत आणि पाणी वाटा येथे दिसेल.",
    communityProposalsHeading: "सामुदायिक प्रस्ताव",
    communityProposalsSub: "प्रस्तावांचे पुनरावलोकन करा आणि तुमचे मत नोंदवा.",
    noProposalsTitle: "या पाणी स्रोतासाठी अद्याप कोणताही प्रस्ताव नाही",
    noProposalsSub: "पाणी-वाटप नियम सुचवणारे पहिले व्हा. तुमचा प्रस्ताव समुदायातील इतर शेतकऱ्यांना दिसेल.",
    createFirstProposal: "पहिले प्रस्ताव तयार करा",
    submitComplaint: "+ तक्रार नोंदवा",
    noComplaints: "अद्याप कोणतीही तक्रार नोंदवलेली नाही. पाणी पुरवठ्यात समस्या आहे का? येथे कळवा!",
    requestScheduleChange: "+ वेळापत्रक बदल विनंती",
    noChangeRequests: "अद्याप कोणत्याही बदल विनंत्या नाहीत. सिंचन वेळापत्रक बदलायचे आहे का? येथे विनंती पाठवा!",
    communityDecisionsBadge: "सामुदायिक निर्णय",
    waterSourceBadge: "पाणी स्रोत",
    farmerPortalBadge: "शेतकरी सिंचन पोर्टल",
    addWaterSource: "+ पाणी स्रोत जोडा",
    noWaterSources: "अद्याप कोणताही पाणी स्रोत जोडलेला नाही. सुरुवात करण्यासाठी तुमचा पहिला पाणी स्रोत जोडा!",
  },
};
