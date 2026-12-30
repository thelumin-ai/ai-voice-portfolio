import type { UseCaseFlowStep, UseCaseRecord, UseCaseResultItem } from './types.ts'
import { isPlaceholderGibberish } from './content/polish.ts'

export type UseCaseAccent = 'blue' | 'amber' | 'emerald' | 'violet' | 'cyan' | 'rose'

export interface UseCaseScenario {
  title: string
  trigger: string
  action: string
  outcome: string
}

export interface UseCaseDialogueTurn {
  speaker: 'AI' | 'Caller'
  text: string
}

export interface UseCaseFaqItem {
  question: string
  answer: string
}

export interface UseCaseComplianceItem {
  title: string
  detail: string
}

export interface RichUseCaseSpec extends UseCaseRecord {
  industry_slug: string
  name: string
  categoryTag: string
  icon_name: string
  accent: UseCaseAccent
  cover_image_url: string
  metaTitle: string
  metaDescription: string
  headline: string
  subhead: string
  bottleneckEyebrow: string
  bottleneckTitle: string
  problem: string
  imageAlt: string
  imageCaptionTitle: string
  imageCaptionText: string
  workflowsTitle: string
  workflowsSubtitle: string
  architectureTitle: string
  architectureSubtitle: string
  complianceSection?: {
    title: string
    subtitle: string
    items: UseCaseComplianceItem[]
  }
  deepDive: {
    title: string
    paragraphs: string[]
  }
  scenarios: UseCaseScenario[]
  sampleDialogue: {
    context: string
    agentName: string
    turns: UseCaseDialogueTurn[]
  }
  features: string[]
  flow: UseCaseFlowStep[]
  results: UseCaseResultItem[]
  integrations: string[]
  faqs: UseCaseFaqItem[]
  vapiAgentId?: string
}

/**
 * Detects stale legacy real-estate rows stored in Supabase from before the
 * compliance & RevOps overhaul (e.g., BANT, lockbox codes, uncited 300%/21x/78% stats,
 * Aria/Apex Realty fictional dialogue, or Fair Housing risks).
 */
export function isLegacyRealEstateCopy(raw?: string | null): boolean {
  const text = (raw || '').trim()
  if (!text) return false
  return /\bBANT\b|lockbox\s+reminders|78%\s+of\s+commissions|Apex\s+Realty|\bAria\b|school\s+district|you\s+and\s+your\s+family|Higher\s+tour\s+conversion\s+odds|Higher\s+lead\s+connect\s+rate/i.test(
    text
  )
}

export const RICH_USE_CASES: RichUseCaseSpec[] = [
  {
    industry_slug: 'real-estate',
    name: 'Real Estate',
    categoryTag: 'Brokerage RevOps & Speed-to-Lead',
    icon_name: 'Home',
    accent: 'blue',
    cover_image_url:
      'https://images.unsplash.com/photo-1560184897-ae75f418493e?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Real Estate AI Voice Agents & Follow Up Boss Automation | Abimbola.AI',
    metaDescription:
      'Speed-to-lead AI voice agents and Follow Up Boss / kvCORE automation for real estate brokerages—with SMS fallback, LPMAMA intake, and TCPA guardrails.',
    headline: 'Real Estate AI Voice Agents & Speed-to-Lead Automation for Brokerages',
    subhead:
      'Connect Zillow, Realtor.com, and IDX inquiries routed into Follow Up Boss or kvCORE to sub-5-second AI voice outreach, automatic no-answer SMS fallback, LPMAMA qualification, and synced agent calendars.',
    bottleneckEyebrow: 'Why Brokerages Lose High-Intent Portal Leads',
    bottleneckTitle: 'The Real Estate Speed-to-Lead Bottleneck',
    problem:
      'Portal and IDX buyer inquiries spike during evenings, live property showings, and busy open-house weekends—exactly when agents cannot answer unfamiliar numbers. When callbacks slip by an hour or cold leads screen an unknown call without instant SMS follow-up, motivated buyers quickly book tours with the first brokerage that responds.',
    imageAlt:
      'Real estate speed-to-lead system connecting Follow Up Boss webhooks to an AI voice agent, SMS fallback, and calendar booking',
    imageCaptionTitle: 'Real Estate RevOps & Speed-to-Lead Architecture',
    imageCaptionText:
      'Triggers off Follow Up Boss peopleCreated webhooks into sub-5s AI voice, automatic A2P 10DLC SMS fallback, and structured CRM logging.',
    workflowsTitle: 'High-Impact Real Estate Workflows',
    workflowsSubtitle:
      'Production inbound, outbound, and SMS fallback workflows engineered for brokerages running Follow Up Boss, kvCORE, or Lofty.',
    architectureTitle: 'Omnichannel Real Estate System Architecture',
    architectureSubtitle:
      'An end-to-end RevOps loop—not a standalone voice bot—covering webhook ingestion, compliance gates, voice, SMS fallback, and long-term nurture.',
    complianceSection: {
      title: 'Compliance & Production Reliability Built In',
      subtitle:
        'Real estate outreach sits under strict federal, carrier, and brokerage rules. Every deployment ships with deterministic guardrails before dialing a single lead.',
      items: [
        {
          title: 'TCPA Prior-Express-Consent Gates',
          detail:
            'Middleware checks lead-source consent timestamps, opt-in flags, and permissible local calling hours before initiating any automated call or text.',
        },
        {
          title: 'Configurable AI & Call-Recording Disclosure',
          detail:
            'Announces AI identity and recording notice cleanly at call start, supporting strict two-party consent states alongside single-party jurisdictions.',
        },
        {
          title: 'Automated DNC & Instant Opt-Out Checks',
          detail:
            'Screens internal and federal/state Do-Not-Call lists prior to dialing and suppresses verbal or SMS STOP opt-outs immediately across voice and text.',
        },
        {
          title: 'A2P 10DLC SMS Compliance',
          detail:
            'Routes fallback texts and buyer tour confirmations through registered A2P 10DLC campaigns with carrier-approved branding and STOP/HELP handling.',
        },
        {
          title: 'Twilio SHAKEN/STIR Caller ID Attestation',
          detail:
            'Signs outbound brokerage caller IDs with SHAKEN/STIR attestation to protect local reputation and keep numbers out of carrier spam filters.',
        },
        {
          title: 'HMAC Webhooks & Dead-Letter Retry Logging',
          detail:
            'Verifies Follow Up Boss and portal webhook signatures via HMAC, queues transient API failures in dead-letter storage, and auto-retries with alerting.',
        },
      ],
    },
    deepDive: {
      title: 'From Standalone Voice Wrapper to Full Real Estate RevOps',
      paragraphs: [
        'Traditional brokerage ISA (Inside Sales Agent) desks struggle with spiky portal volume, evening and weekend coverage gaps, and manual CRM hygiene. Rather than bolting a standalone chatbot onto your phone line, we wire your actual system of record: Zillow, Realtor.com, Meta Lead Ads, and IDX inquiries flow into Follow Up Boss (firing the FUB peopleCreated webhook) or kvCORE/Lofty, passing through deduplication and TCPA/DNC checks before an AI voice attempt triggers in under five seconds.',
        'During the call—or via automatic conversational SMS fallback whenever a buyer screens an unknown number—the assistant runs structured LPMAMA qualification (Location, Price, Motivation, Agent representation, Mortgage readiness, and Appointment) while answering listing questions strictly from CRM/IDX-synced objective property fields (beds, baths, square footage, HOA fees, and list price). Ready buyers are warm-transferred to on-duty agents or scheduled onto verified calendars with separate buyer tour confirmations and internal agent showing briefs.',
      ],
    },
    scenarios: [
      {
        title: 'Portal Buyer Speed-to-Lead via Follow Up Boss Webhook',
        trigger:
          'Zillow, Realtor.com, or IDX tour request flows into Follow Up Boss and triggers the FUB peopleCreated webhook.',
        action:
          'Deduplicates the contact, verifies TCPA/DNC gates, dials within 5 seconds (or triggers SMS fallback on no-answer), and runs conversational LPMAMA qualification.',
        outcome:
          'Confirmed showing on the agent calendar, separate buyer tour confirmation SMS and internal agent showing brief, plus structured LPMAMA notes synced in Follow Up Boss.',
      },
      {
        title: 'Homeowner Seller Valuation & Listing Consultation Intake',
        trigger:
          'Homeowner submits a home equity or CMA inquiry from Meta Lead Ads, Google, or your brokerage site into Follow Up Boss or kvCORE.',
        action:
          'Captures property condition notes, target listing timeline, motivation, and whether the owner plans to buy concurrently after closing.',
        outcome:
          'Motivated sellers booked for a listing consultation; longer-horizon owners tagged automatically into 30/60/90-day Follow Up Boss nurture sequences.',
      },
      {
        title: 'After-Hours Sign-Rider & Objective Listing Hotline',
        trigger: 'Drive-by buyer calls a yard-sign number or listing extension outside office hours.',
        action:
          'Answers immediately using objective CRM/IDX-synced property fields—bedrooms, bathrooms, square footage, HOA fees, and list price—without Fair Housing steering or guesswork.',
        outcome:
          'Zero missed curb-side leads, objective property sheet texted to the buyer via A2P 10DLC SMS, and a next-day showing request routed to the listing agent.',
      },
    ],
    sampleDialogue: {
      context:
        'Outbound call triggered via Follow Up Boss peopleCreated webhook 4 seconds after a portal inquiry on 412 Oakridge Ave',
      agentName: 'Northstar Brokerage Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hi Daniel, this is the automated intake assistant for Northstar Brokerage calling on a recorded line—saw you just requested details on 412 Oakridge Ave. Do you have 30 seconds?',
        },
        {
          speaker: 'Caller',
          text: 'Wait—are you an AI? I am actually stepping into a meeting at work, can you just text me the details?',
        },
        {
          speaker: 'AI',
          text: 'Yes, I am Northstar’s automated assistant, and I completely understand you are heading into a meeting. I will text you the 412 Oakridge property sheet—3 bed, 2.5 bath, 2,140 sq ft, listed at $615k—right now. Before I let you go, are you already working exclusively with an agent, or open to a quick showing this weekend?',
        },
        {
          speaker: 'Caller',
          text: 'Not working with an agent yet—pre-approved up to $650k and aiming to move before August. Just text me Saturday options.',
        },
        {
          speaker: 'AI',
          text: 'Got it—no exclusive agent, pre-approved up to $650k, targeting August. I am texting Saturday tour windows and the objective property sheet now, and our buyer specialist will see your notes in the system. Have a great meeting.',
        },
        {
          speaker: 'AI',
          text: '[Post-Call Automation → A2P 10DLC SMS sent with listing details & Saturday slots | Follow Up Boss updated with LPMAMA notes, recording link & Stage: Qualified Buyer | Internal agent showing brief queued]',
        },
      ],
    },
    features: [
      'Sub-5-second callback triggered from Follow Up Boss peopleCreated or kvCORE webhooks',
      'Objective CRM/IDX-synced listing Q&A (beds, baths, sq ft, HOA, list price)',
      'Structured LPMAMA qualification (Location, Price, Motivation, Agent, Mortgage, Appointment)',
      'Automatic A2P 10DLC conversational SMS fallback when cold leads screen calls',
      'Separate buyer tour confirmation SMS and internal agent showing briefs',
      'TCPA consent gates, AI/recording disclosures, DNC checks & SHAKEN/STIR attestation',
    ],
    flow: [
      {
        step: 'Ingestion & Deduplication',
        desc: 'Zillow, Realtor.com, Meta, and IDX leads route into Follow Up Boss (triggering the peopleCreated webhook) or kvCORE/Lofty, where middleware deduplicates existing contacts and runs TCPA consent and DNC checks.',
      },
      {
        step: 'Sub-5s AI Voice Attempt',
        desc: 'Verified leads receive a SHAKEN/STIR-signed outbound call within 5 seconds featuring clear AI disclosure, contextual LPMAMA qualification, and optional warm SIP transfer with a whispered agent brief.',
      },
      {
        step: 'Automated No-Answer SMS Fallback',
        desc: 'Because 70%+ of cold portal leads screen unknown calls, unanswered attempts immediately launch an A2P 10DLC-compliant conversational SMS thread that shares objective listing details and books tours over text.',
      },
      {
        step: 'CRM Pipeline & Long-Term Nurture',
        desc: 'Structured LPMAMA notes, call recordings, transcripts, and stage updates sync cleanly into Follow Up Boss or kvCORE, enrolling non-immediate prospects into 30/60/90-day automated reactivation.',
      },
    ],
    results: [
      { stat: '<5s', label: 'Webhook-to-Call Trigger' },
      { stat: 'Voice + SMS', label: 'Automatic No-Answer Fallback' },
      { stat: '100%', label: 'Follow Up Boss / CRM Sync' },
    ],
    integrations: [
      'Follow Up Boss',
      'kvCORE',
      'Lofty (Chime)',
      'Zillow Premier Agent (via FUB)',
      'Twilio (SHAKEN/STIR & 10DLC)',
      'n8n',
      'Calendly / Google Calendar',
    ],
    faqs: [
      {
        question:
          'How do you handle TCPA compliance, AI disclosure, and DNC lists for outbound real estate calls?',
        answer:
          'Every outbound trigger passes through a pre-dial middleware gate that verifies prior express consent from your lead source, enforces local calling windows, and checks internal and federal/state DNC lists before dialing. Calls open with configurable AI identification and recording disclosure tailored for two-party consent states, and any verbal or SMS STOP opt-out immediately suppresses future outreach across voice and text.',
      },
      {
        question:
          'How does the system connect with Follow Up Boss, kvCORE, and Zillow Premier Agent leads?',
        answer:
          'Zillow Premier Agent, Realtor.com, Meta Lead Ads, and IDX websites route leads straight into Follow Up Boss or kvCORE/Lofty. Our middleware subscribes to the Follow Up Boss peopleCreated webhook (verified via HMAC) so every lead is deduplicated, enriched with CRM/IDX listing metadata, and updated with structured LPMAMA notes, recordings, and stage changes automatically.',
      },
      {
        question: "What happens when a buyer doesn't pick up the phone?",
        answer:
          'Most cold portal leads screen unknown numbers on the first ring. When a call hits voicemail or goes unanswered, the system immediately switches to an A2P 10DLC-compliant conversational SMS thread referencing the exact listing, followed by a configurable voice + SMS retry cadence and 30/60/90-day CRM reactivation if they are still early in their search.',
      },
      {
        question: 'How does the agent avoid Fair Housing violations and inaccurate MLS details?',
        answer:
          'The assistant is strictly constrained to objective, CRM/IDX-synced property fields—bedrooms, bathrooms, square footage, HOA fees, property type, and list price. Prompts explicitly prohibit demographic, neighborhood, or school-steering commentary, and any subjective or unverified property question is logged cleanly for a licensed agent.',
      },
      {
        question: 'What is the realistic timeline and rollout process for a brokerage?',
        answer:
          'Most brokerage deployments take 2 to 4 weeks from kickoff to production: Week 1 covers your Follow Up Boss / kvCORE schema audit, TCPA/A2P 10DLC verification, and LPMAMA prompt design; Weeks 2–3 cover webhook middleware, voice + SMS fallback engineering, and staging edge-case testing; Week 4 covers live rollout, monitoring, and full team handoff.',
      },
    ],
    vapiAgentId: '087efbdc-3fcf-4329-a12e-819eb64d3882',
  },
  {
    industry_slug: 'solar',
    name: 'Solar & Energy',
    categoryTag: 'Clean Energy & Residential Solar',
    icon_name: 'Sun',
    accent: 'amber',
    cover_image_url:
      'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Solar Lead Pre-Qualification & Utility Screening AI | Abimbola.AI',
    metaDescription:
      'Automate residential solar lead qualification by homeownership, monthly kWh bill, utility provider, and roof sun exposure—synced to Aurora, Enerflo, and CRM.',
    headline: 'High-Volume Homeowner Pre-Qualification for Solar Installers',
    subhead:
      'Screen thousands of solar ad leads automatically by homeownership, monthly kWh bill, roof condition, and sun exposure—so closers only sit with qualified homeowners.',
    bottleneckEyebrow: 'Why Solar Closers Burn Hours on Unqualified Sits',
    bottleneckTitle: 'The Residential Solar Qualification Bottleneck',
    problem:
      'Solar EPCs and dealers generate massive paid-social lead volume, but a large share of form fills turn out to be renters, mobile homes, heavily shaded roofs, or sub-$100 electric bills. Human setters burn hours redialing voicemails while qualified homeowners book with faster competitors.',
    imageAlt:
      'Residential solar lead automation connecting ad funnels to AI voice qualification, utility bill SMS capture, and Aurora proposal workflows',
    imageCaptionTitle: 'Solar Pre-Qualification & Proposal Pipeline',
    imageCaptionText:
      'Screens homeownership, utility territory, and monthly kWh spend while collecting utility bill uploads via SMS before the closer sits.',
    workflowsTitle: 'High-Impact Solar Sales Workflows',
    workflowsSubtitle:
      'Pre-screen paid-social funnels, reactivate aged utility territories, and confirm decision-maker sit readiness automatically.',
    architectureTitle: 'Solar Qualification & Proposal Architecture',
    architectureSubtitle:
      'How paid-social inquiries turn into proposal-ready sits in Aurora, Enerflo, and your CRM.',
    deepDive: {
      title: 'Eliminating Wasted Closer Appointments in Solar Sales',
      paragraphs: [
        'Solar unit economics depend on keeping closer calendars packed with sit-ready, utility-qualified homeowners. Manual setter floors suffer from high turnover, inconsistent objection handling, and missed callback windows when ad campaigns spike in peak summer months.',
        'Our Solar Voice AI dials every new lead immediately, verifies single-family homeownership, confirms average monthly electric bills ($150+ threshold), checks roof age and shading, collects the utility provider name for proposal modeling, and schedules a confirmed virtual or in-home design consultation.',
      ],
    },
    scenarios: [
      {
        title: 'Paid Social Lead Pre-Screen',
        trigger: 'Homeowner clicks a "Check Solar Incentives by ZIP Code" Facebook/YouTube ad.',
        action:
          'Verifies homeowner status, utility provider, average monthly bill, and credit/financing comfort.',
        outcome:
          'Design proposal triggered in Aurora/Solo and closer appointment booked with utility bill upload link texted.',
      },
      {
        title: 'Aged Database Reactivation',
        trigger: 'Utility rate hike announced in a target territory with 10,000+ unconverted CRM leads.',
        action:
          'Runs TCPA-compliant outbound campaigns referencing the local utility rate increase to re-open conversations.',
        outcome: 'Dormant leads converted into fresh design sits at zero incremental ad spend.',
      },
      {
        title: 'Appointment Sit-Rate & Bill Collection',
        trigger: '24 hours prior to a scheduled solar consultation.',
        action:
          'Calls homeowner to confirm both decision-makers will attend and reminds them to upload their latest kWh statement.',
        outcome: 'Sit rates climb because proposals are modeled accurately before the rep joins Zoom.',
      },
    ],
    sampleDialogue: {
      context: 'Outbound qualification call following a solar rebate eligibility form submission',
      agentName: 'SunPeak Energy Qualifier (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hi Lydia, this is the automated solar intake assistant with SunPeak Energy—you just checked net-metering incentives for your home in Phoenix. Do you have sixty seconds to verify if your roof qualifies?',
        },
        {
          speaker: 'Caller',
          text: 'Sure, our summer APS electric bills have been brutal lately.',
        },
        {
          speaker: 'AI',
          text: 'APS summer peak rates add up fast. Are you the homeowner on title, and roughly what does your monthly APS bill average across the year?',
        },
        {
          speaker: 'Caller',
          text: 'Yes, we own the house. It averages around $260 a month—over $400 in July.',
        },
        {
          speaker: 'AI',
          text: 'At $260 average with APS, homes typically see strong offset potential. Does your south or west roof get clear afternoon sun without heavy tree shade?',
        },
        {
          speaker: 'Caller',
          text: 'Zero trees over the roof, full sun all day.',
        },
      ],
    },
    features: [
      'Homeowner vs. renter & property-type verification',
      'Monthly utility bill & electric provider screening',
      'Roof age, material & tree-shading qualification',
      'Automated SMS link to collect utility bill photos before the sit',
      'Both decision-makers attendance confirmation prior to Zoom/in-home visits',
      'TCPA-gated aged solar lead reactivation campaigns during utility rate hikes',
    ],
    flow: [
      {
        step: 'Ad Funnel Lead Ingested',
        desc: 'Lead enters from Meta, TikTok, Google, or landing page quiz with ZIP code, consent record, and phone number.',
      },
      {
        step: 'Eligibility & Utility Screen',
        desc: 'AI confirms homeownership, utility company, $150+ monthly bill, and unshaded roof viability.',
      },
      {
        step: 'Utility Bill Capture via SMS',
        desc: 'Sends an instant text link during the call so engineering can model roof irradiance in Aurora before the sit.',
      },
      {
        step: 'Closer Calendar Handoff',
        desc: 'Books the solar consultation when decision-makers are available and logs structured qualification notes to CRM.',
      },
    ],
    results: [
      { stat: '12hrs', label: 'Saved per setter weekly' },
      { stat: '4x', label: 'Qualified sit throughput' },
      { stat: '38%', label: 'Higher consultation show rate' },
    ],
    integrations: [
      'Aurora Solar',
      'GoHighLevel',
      'HubSpot',
      'Salesforce',
      'Enerflo',
      'Calendly',
    ],
    faqs: [
      {
        question: 'Can the solar AI disqualify renters, mobile homes, and low electric bills automatically?',
        answer:
          'Yes. The qualification flow screens single-family homeownership, utility provider, average monthly kWh spend, and basic roof shading early in the conversation—politely exiting unqualified leads while routing eligible homeowners straight to closer calendars.',
      },
      {
        question: 'How does utility bill collection work before a solar design consultation?',
        answer:
          'While confirming a consultation slot, the workflow texts a secure upload link via A2P 10DLC SMS and follows up automatically 24 hours before the sit so your design team can generate an accurate Aurora or Solo proposal ahead of time.',
      },
      {
        question: 'Does it integrate with Enerflo, GoHighLevel, HubSpot, and Aurora Solar?',
        answer:
          'Yes. Using n8n and signed webhook middleware, structured homeowner attributes, utility names, monthly bill estimates, and call recordings sync directly into Enerflo, GoHighLevel, HubSpot, or Salesforce.',
      },
      {
        question: 'How long does it take to deploy a solar pre-qualification pipeline?',
        answer:
          'Typical solar EPC and dealer rollouts ship in 2 to 4 weeks, including territory/utility rule configuration, TCPA consent gates, SMS bill-upload flows, and staging QA.',
      },
    ],
  },
  {
    industry_slug: 'home-services',
    name: 'Home Services',
    categoryTag: 'HVAC, Plumbing, Electrical & Roofing',
    icon_name: 'Hammer',
    accent: 'amber',
    cover_image_url:
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?q=80&w=1200&auto=format&fit=crop',
    metaTitle: '24/7 Home Services Emergency Dispatch & Trade Booking AI | Abimbola.AI',
    metaDescription:
      'Answer every HVAC, plumbing, electrical, and roofing call on ring one—triaging emergencies, verifying ZIP codes, and booking ServiceTitan or Jobber.',
    headline: '24/7 Emergency Triage, Booking & Dispatch for Trade Contractors',
    subhead:
      'Answer every plumbing, HVAC, electrical, and roofing call on the first ring—separating urgent emergencies from routine jobs and booking straight into your dispatch board.',
    bottleneckEyebrow: 'Why Trade Contractors Miss Emergency Tickets',
    bottleneckTitle: 'The Peak-Season & After-Hours Dispatch Bottleneck',
    problem:
      'When a homeowner has a burst pipe at 11 PM or a dead AC unit in August, they do not leave a voicemail—they call the next contractor on Google Local Services. Traditional answering services take messages without booking jobs, costing home-service companies high-ticket emergency dispatches.',
    imageAlt:
      'Home services dispatch automation connecting inbound emergency calls to ZIP validation, severity triage, and ServiceTitan job booking',
    imageCaptionTitle: '24/7 Trade Dispatch & FSM Integration',
    imageCaptionText:
      'Handles storm and heatwave call surges with zero hold time, territory ZIP checks, and direct ServiceTitan / Jobber job creation.',
    workflowsTitle: 'High-Impact Contractor Workflows',
    workflowsSubtitle:
      'Emergency paging, peak-season surge answering, and seasonal club-membership recalls built for trade ops.',
    architectureTitle: 'Trade Dispatch Execution Architecture',
    architectureSubtitle:
      'How inbound homeowner calls move from ring-one triage into ServiceTitan, Housecall Pro, or Jobber.',
    deepDive: {
      title: 'First-Ring Dispatch Without Overnight Answering-Service Mistakes',
      paragraphs: [
        'Generic call centers read rigid intake sheets, misquote diagnostic fees, and dump unbooked message slips onto your morning CSRs—by which time the homeowner has already hired another truck. Worse, missed Google Local Services Ads (LSA) calls actively hurt your local search ranking.',
        'Our Home Services Voice AI understands trade-specific symptoms (no-cool vs. refrigerant leak, main-line backup vs. dripping faucet, panel breaker trip), verifies service-area ZIP codes, transparently communicates dispatch/diagnostic fees, routes true emergencies to your on-call tech, and books standard arrival windows directly into ServiceTitan, Housecall Pro, or Jobber.',
      ],
    },
    scenarios: [
      {
        title: 'After-Hours Emergency Triage & On-Call Escalation',
        trigger: 'Homeowner calls at 1:15 AM reporting water leaking through a ceiling.',
        action:
          'Confirms service ZIP, advises safe main shutoff step if appropriate, quotes emergency dispatch fee, and pages on-call plumber.',
        outcome: 'High-ticket emergency job captured and dispatched immediately instead of lost to voicemail.',
      },
      {
        title: 'Peak-Season HVAC Tune-Up & Repair Booking',
        trigger: 'First 95°F heatwave triggers 80 simultaneous inbound AC calls.',
        action:
          'Handles unlimited concurrent calls with zero hold music, checks real technician zone capacity, and books 2-hour arrival windows.',
        outcome: 'Every caller answered on ring one; dispatch board filled cleanly by geographic zone.',
      },
      {
        title: 'Club Membership & Seasonal Maintenance Recall',
        trigger: 'Spring/Fall maintenance due for 1,500 existing HVAC/plumbing customers.',
        action:
          'Places friendly outbound reminder calls to book included seasonal inspections before peak weather hits.',
        outcome: 'Shoulder-season tech utilization stays full and replacement opportunities surface early.',
      },
    ],
    sampleDialogue: {
      context: 'Inbound emergency HVAC call at 9:40 PM during a summer evening',
      agentName: 'Comfort Dispatch Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Thanks for calling Apex Heating & Air 24/7 dispatch—this is our automated dispatch coordinator. How can we help get your home comfortable tonight?',
        },
        {
          speaker: 'Caller',
          text: 'Our AC is blowing warm air and it is already 84 degrees upstairs with two young kids.',
        },
        {
          speaker: 'AI',
          text: 'I am sorry you are dealing with that tonight—let us get a tech out to you. What is your 5-digit ZIP code so I can check our on-call truck in your area?',
        },
        {
          speaker: 'Caller',
          text: '75024 in Plano.',
        },
        {
          speaker: 'AI',
          text: 'We cover 75024. Our on-call senior tech has an emergency window tonight between 10:30 and 11:30 PM with a $99 diagnostic fee waived toward any repair, or tomorrow at 8:00 AM for $69. Which do you prefer?',
        },
        {
          speaker: 'Caller',
          text: 'Please send them tonight at 10:30—thank you!',
        },
      ],
    },
    features: [
      'Zero-hold concurrent answering for Google LSA & storm surges',
      'Service-area ZIP code & property-type validation',
      'Emergency vs. routine severity triage with on-call tech escalation',
      'Transparent diagnostic fee disclosure & arrival-window booking',
      'Direct job creation in ServiceTitan, Housecall Pro & Jobber',
      'Automated SMS arrival-window confirmation to homeowners',
    ],
    flow: [
      {
        step: 'Inbound Call Answered on Ring 1',
        desc: 'Picks up 24/7/365—even when 20 homeowners call simultaneously during weather spikes.',
      },
      {
        step: 'Issue Triage & ZIP Verification',
        desc: 'Identifies trade category, urgency level, equipment age, and confirms the address is inside your territory.',
      },
      {
        step: 'Dispatch Board Slot Selection',
        desc: 'Quotes diagnostic pricing clearly and selects an available technician arrival window.',
      },
      {
        step: 'Job Logged & On-Call Alerted',
        desc: 'Pushes full job ticket to FSM software and pages the on-call tech via SMS/call for urgent dispatches.',
      },
    ],
    results: [
      { stat: '40%', label: 'More booked service tickets' },
      { stat: '0s', label: 'Caller hold time in peak surges' },
      { stat: '24/7', label: 'Live emergency dispatch' },
    ],
    integrations: [
      'ServiceTitan',
      'Housecall Pro',
      'Jobber',
      'FieldEdge',
      'Google Local Services',
      'Twilio',
    ],
    faqs: [
      {
        question: 'How does the dispatch agent separate real after-hours emergencies from routine estimates?',
        answer:
          'We configure deterministic trade triage rules—active leaks, gas smells, electrical hazards, or no-cool/no-heat extremes trigger on-call technician escalation and emergency fee disclosure, while routine maintenance or quote requests book standard next-day arrival windows.',
      },
      {
        question: 'Can it verify service-area ZIP codes before booking a truck?',
        answer:
          'Yes. Every caller’s 5-digit ZIP code is checked against your exact territory table in real time so out-of-area calls never consume technician slots or incur wasted dispatch miles.',
      },
      {
        question: 'Does it write jobs straight into ServiceTitan, Housecall Pro, or Jobber?',
        answer:
          'Yes. Customer details, equipment notes, issue severity, quoted diagnostic fee, and confirmed arrival window sync via API or webhook middleware into ServiceTitan, Housecall Pro, Jobber, or FieldEdge.',
      },
      {
        question: 'How fast can a home-services dispatch system launch?',
        answer:
          'Most HVAC, plumbing, electrical, and roofing deployments go live in 2 to 4 weeks—covering territory tables, emergency escalation routing, FSM sync, and realistic surge testing.',
      },
    ],
  },
  {
    industry_slug: 'consulting',
    name: 'Consulting & Agencies',
    categoryTag: 'B2B Advisory, Legal & Professional Services',
    icon_name: 'Briefcase',
    accent: 'violet',
    cover_image_url:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Executive Intake & B2B Consulting Qualification AI | Abimbola.AI',
    metaDescription:
      'Protect partner calendars with structured voice intake for consulting firms, agencies, and law practices—capturing scope, budget fit, and HubSpot/Clio briefs.',
    headline: 'Executive Discovery Intake & Consultation Qualification',
    subhead:
      'Conduct structured voice discovery interviews with prospective clients—capturing scope, budget floor, urgency, and practice-area fit before booking senior partners.',
    bottleneckEyebrow: 'Why Senior Partners Waste Hours on Unqualified Calls',
    bottleneckTitle: 'The Advisory & Agency Intake Bottleneck',
    problem:
      'Partners, attorneys, and agency principals lose 8–12 billable hours every week sitting on discovery calls with under-budget or out-of-scope prospects, while high-retainer inquiries wait days for manual email back-and-forth.',
    imageAlt:
      'B2B consulting and legal intake architecture routing prospective client calls through scope qualification into HubSpot, Clio, and Slack briefs',
    imageCaptionTitle: 'Executive Intake & Partner Routing',
    imageCaptionText:
      'Screens retainer budget, practice-area fit, and conflict details before unlocking partner calendars with structured Slack/CRM briefs.',
    workflowsTitle: 'High-Impact Advisory & Legal Workflows',
    workflowsSubtitle:
      'Retainer pre-qualification, legal conflict pre-checks, and post-webinar executive follow-up.',
    architectureTitle: 'Advisory Intake & Partner Routing Flow',
    architectureSubtitle:
      'How inbound web and phone inquiries become partner-ready discovery briefs.',
    deepDive: {
      title: 'Protecting Partner Calendars While Elevating Client Experience',
      paragraphs: [
        'Multi-page web intake forms suffer steep drop-off rates because busy executives prefer explaining their situation out loud rather than typing essays into form boxes. Conversely, letting anyone book a 45-minute calendar link floods senior advisors with unqualified tire-kickers.',
        'Our Professional Services Voice AI acts as a polished executive intake coordinator: it greets prospective clients immediately, asks nuanced scoping questions tailored to your practice areas, gracefully redirects out-of-budget inquiries to alternative resources, and delivers a structured executive brief ahead of every booked partner strategy call.',
      ],
    },
    scenarios: [
      {
        title: 'B2B Agency Retainer Qualification',
        trigger: 'CMO or founder submits a "Work With Us" inquiry on your agency site.',
        action:
          'Calls to explore current revenue stage, operational bottleneck, target launch date, and monthly retainer alignment.',
        outcome:
          'Qualified prospects booked with managing partner + executive brief posted to Slack & HubSpot.',
      },
      {
        title: 'Law Firm Case Intake & Conflict Pre-Check',
        trigger:
          'Prospective client calls a legal practice regarding a business dispute, injury, or estate matter.',
        action:
          'Captures incident dates, jurisdiction, opposing party names for conflict screening, and matter urgency.',
        outcome: 'Structured case file created in Clio/Lawmatics and attorney consultation scheduled.',
      },
      {
        title: 'Webinar & Executive Event Follow-Up',
        trigger: '150 B2B leaders attend a live workshop or download a benchmark whitepaper.',
        action:
          'Places personalized follow-up calls offering a 15-minute diagnostic audit based on the topic they engaged with.',
        outcome: 'Higher workshop-to-pipeline conversion without manual SDR chasing.',
      },
    ],
    sampleDialogue: {
      context: 'Inbound consultation intake for a B2B growth & automation advisory firm',
      agentName: 'Vanguard Intake Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hello, thank you for reaching out to Vanguard Advisory. I am our automated intake coordinator—I can capture a quick 2-minute overview so we pair you with the right partner.',
        },
        {
          speaker: 'Caller',
          text: 'Great—we are a 45-person logistics company looking to automate our customer quoting and dispatch calls.',
        },
        {
          speaker: 'AI',
          text: 'That is right in our wheelhouse. Roughly how many inbound quote or dispatch calls does your team handle weekly right now?',
        },
        {
          speaker: 'Caller',
          text: 'Around 1,200 calls a week across three regional offices.',
        },
        {
          speaker: 'AI',
          text: 'Got it—at 1,200 weekly calls, custom ERP integration makes a major impact. Are you targeting deployment this quarter, and have you allocated budget in our typical $10k–$25k implementation range?',
        },
        {
          speaker: 'Caller',
          text: 'Yes, Q2 rollout is our priority and that budget works for us.',
        },
      ],
    },
    features: [
      'Nuanced budget-floor, authority & scope qualification',
      'Polished redirection for out-of-scope or sub-minimum inquiries',
      'Structured executive intake briefs sent to Slack, Notion & CRM',
      'Legal & advisory jurisdiction / conflict-check data capture',
      'Round-robin partner calendar routing by specialty',
      'Post-webinar & whitepaper executive pipeline follow-up',
    ],
    flow: [
      {
        step: 'Inquiry Received (Web or Phone)',
        desc: 'Prospect calls your main advisory line or submits a consultation request form.',
      },
      {
        step: 'Structured Voice Discovery',
        desc: 'AI conducts a natural 2–3 minute intake covering company size, pain point, timeline, and budget fit.',
      },
      {
        step: 'Fit Scoring & Routing',
        desc: 'High-fit prospects unlock direct partner calendar slots; non-fit leads receive helpful self-serve resources.',
      },
      {
        step: 'Partner Brief Delivered',
        desc: 'Full transcript, extracted summary, and CRM deal record arrive before the strategy call begins.',
      },
    ],
    results: [
      { stat: '60%', label: 'Faster client onboarding' },
      { stat: '9hrs', label: 'Partner time saved weekly' },
      { stat: '100%', label: 'Pre-call executive briefs' },
    ],
    integrations: ['HubSpot', 'Clio', 'Lawmatics', 'Slack', 'Calendly', 'Notion'],
    faqs: [
      {
        question: 'How does the intake assistant handle prospects below our minimum retainer or fee floor?',
        answer:
          'Rather than abruptly rejecting callers, the assistant politely explains your typical engagement scope, captures their email, and sends curated self-serve guides or referral partners—protecting partner calendars while keeping brand goodwill intact.',
      },
      {
        question: 'Can law firms collect conflict-check details without giving legal advice?',
        answer:
          'Yes. Legal intake prompts enforce strict guardrails—never offering legal opinions or promising representation—while capturing practice area, jurisdiction, incident dates, and opposing-party names straight into Clio or Lawmatics for attorney review.',
      },
      {
        question: 'What does a partner see before joining a booked strategy call?',
        answer:
          'Within seconds of hangup, a formatted brief containing company profile, scope summary, budget alignment, call recording, and CRM deal link lands in Slack, Notion, or HubSpot.',
      },
      {
        question: 'How long does it take to deploy an advisory or legal intake workflow?',
        answer:
          'Most consulting, agency, and legal intake systems launch in 2 to 4 weeks, covering practice-area routing logic, CRM/Clio integration, and stakeholder QA.',
      },
    ],
  },
  {
    industry_slug: 'finance',
    name: 'Finance & Insurance',
    categoryTag: 'Lending, Wealth & Insurance Carriers',
    icon_name: 'BarChart',
    accent: 'emerald',
    cover_image_url:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Compliance-Guardrailed Voice AI for Finance & Insurance | Abimbola.AI',
    metaDescription:
      'Automate borrower pre-screening, policy renewals, and FNOL claims intake with verbatim disclosures, DNC/TCPA checks, and immutable CRM audit logs.',
    headline: 'Compliance-Guardrailed Voice AI for Finance & Insurance',
    subhead:
      'Automate borrower pre-qualification, policy renewal outreach, and First-Notice-of-Loss (FNOL) claims intake with deterministic disclosures, DNC checks, and full audit logs.',
    bottleneckEyebrow: 'Why Regulated Financial Teams Face Intake & Audit Risk',
    bottleneckTitle: 'The Regulated Intake & Compliance Bottleneck',
    problem:
      'Financial institutions, mortgage brokers, and insurance agencies face strict TCPA, disclosure, and audit rules. Human reps occasionally skip mandatory verbatim disclosures or mislog consent, while borrowers and policyholders wait on hold during rate drops or storm claim surges.',
    imageAlt:
      'Regulated finance and insurance voice pipeline connecting verbatim compliance disclosures, FNOL claims intake, and licensed advisor transfers',
    imageCaptionTitle: 'Compliance-First Financial Intake Pipeline',
    imageCaptionText:
      'Delivers verbatim regulatory disclosures, state-licensed routing, and immutable audio/JSON audit trails to LOS or AMS systems.',
    workflowsTitle: 'High-Impact Lending & Insurance Workflows',
    workflowsSubtitle:
      'Borrower pre-screening, 24/7 FNOL claims filing, and automated policy-lapse prevention.',
    architectureTitle: 'Regulated Financial Call & Audit Architecture',
    architectureSubtitle:
      'Deterministic compliance gates from connection through licensed handoff and immutable archiving.',
    deepDive: {
      title: 'Deterministic Compliance Meets Zero-Wait Policyholder Care',
      paragraphs: [
        'In regulated financial workflows, improvisation is a liability: every rate inquiry, loan pre-screen, or insurance quote requires consistent recording disclosures, explicit opt-in verification, and zero unauthorized financial advice.',
        'Our Finance & Insurance Voice AI enforces strict prompt guardrails: it delivers verbatim regulatory disclosures at call start, checks Do-Not-Call (DNC) and time-of-day calling windows automatically, gathers structured underwriting or FNOL data without hallucinating policy coverage, and transfers licensed discussions seamlessly to NMLS/state-licensed advisors.',
      ],
    },
    scenarios: [
      {
        title: 'Mortgage & Lending Rate-Drop Pre-Screen',
        trigger: 'Borrower requests refinance or DSCR loan options online.',
        action:
          'Reads required recording disclosure, verifies property state, estimated LTV/credit tier, and bridges to a state-licensed loan officer.',
        outcome: 'Licensed MLOs receive pre-vetted live transfers with complete 1003 starter notes.',
      },
      {
        title: 'Insurance First-Notice-of-Loss (FNOL) Claims Intake',
        trigger: 'Policyholder calls after an auto collision or severe weather event.',
        action:
          'Verifies policy number, confirms everyone is safe, captures incident time/location/photos via SMS, and opens claim ticket.',
        outcome: 'Empathetic, zero-wait FNOL filing even during regional storm claim spikes.',
      },
      {
        title: 'Policy Renewal & Lapse Prevention',
        trigger: '15 days before auto, life, or commercial policy renewal deadline.',
        action:
          'Reminds policyholder of upcoming renewal, answers billing schedule questions, or books an annual coverage review.',
        outcome: 'Higher policy retention and reduced involuntary payment lapses.',
      },
    ],
    sampleDialogue: {
      context: 'Inbound mortgage refinance pre-qualification with mandatory verbatim disclosure',
      agentName: 'Meridian Lending Intake (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Thank you for calling Meridian Home Lending. Please note this call is recorded for quality and regulatory compliance. I am an automated intake assistant—are you looking into a new home purchase or a refinance today?',
        },
        {
          speaker: 'Caller',
          text: 'We are looking to refinance our primary residence in Texas.',
        },
        {
          speaker: 'AI',
          text: 'We have Texas-licensed loan officers available right now. Roughly what is your estimated home value and current mortgage balance?',
        },
        {
          speaker: 'Caller',
          text: 'Home is worth around $520,000 and we owe about $360,000.',
        },
        {
          speaker: 'AI',
          text: 'Thank you—that puts you right around 69% loan-to-value. Are you looking simply to lower your rate and payment, or also take cash out at closing?',
        },
        {
          speaker: 'Caller',
          text: 'Just lower our monthly rate—no cash out.',
        },
      ],
    },
    features: [
      '100% verbatim recording & regulatory disclosure delivery',
      'Automated TCPA time-zone window & DNC list enforcement',
      'Strict anti-hallucination guardrails (never gives unlicensed advice)',
      'State-by-state routing to NMLS or state-licensed producers',
      '24/7 First-Notice-of-Loss (FNOL) claims intake & photo link SMS',
      'Immutable call audio, timestamped consent & transcript archiving',
    ],
    flow: [
      {
        step: 'Compliance Pre-Check & Disclosure',
        desc: 'Validates calling window/consent status and delivers mandatory verbatim disclosures at connection.',
      },
      {
        step: 'Structured Fact-Finding',
        desc: 'Collects state, product type, coverage/loan parameters, or FNOL claim details within strict guardrails.',
      },
      {
        step: 'Licensed Advisor Bridge',
        desc: 'Routes rate quotes or coverage binding live to an advisor licensed in the caller’s exact jurisdiction.',
      },
      {
        step: 'Immutable Audit Trail',
        desc: 'Archives audio, full transcript, consent flags, and structured JSON into your LOS, AMS, or CRM.',
      },
    ],
    results: [
      { stat: '100%', label: 'Verbatim disclosure adherence' },
      { stat: '50%', label: 'Lower intake cost per file' },
      { stat: '<15s', label: 'FNOL & borrower pickup time' },
    ],
    integrations: [
      'Salesforce Financial Services',
      'Encompass / Arive',
      'Applied Epic',
      'HawkSoft',
      'HubSpot',
      'Twilio',
    ],
    faqs: [
      {
        question: 'How do you guarantee the AI never quotes unapproved interest rates or binds coverage?',
        answer:
          'Prompt policies and tool-call boundaries restrict the AI strictly to intake, eligibility data capture, and scheduling. Whenever a borrower asks for rate locks, APR quotes, or policy binding, the system warm-transfers to a state-licensed MLO or insurance producer.',
      },
      {
        question: 'Are verbatim disclosures and consent timestamps archived for compliance audits?',
        answer:
          'Yes. Every call stores full audio, turn-by-turn transcripts, disclosure delivery timestamps, consent records, and structured JSON outputs into your LOS, AMS, or PostgreSQL/Supabase archive.',
      },
      {
        question: 'Can the FNOL claims workflow handle sudden storm or catastrophe call surges?',
        answer:
          'Yes. Concurrent voice sessions scale automatically without hold queues, collecting policy numbers, safety confirmations, incident details, and damage photos via SMS links straight into your claims queue.',
      },
      {
        question: 'What is the rollout timeline for a regulated finance or insurance deployment?',
        answer:
          'Compliance-reviewed deployments typically take 2 to 4 weeks, including legal/disclosure sign-off, state-licensed routing tables, LOS/AMS webhook sync, and edge-case audit testing.',
      },
    ],
  },
  {
    industry_slug: 'customer-support',
    name: 'Customer Support',
    categoryTag: 'Inbound CX, SaaS & E-Commerce',
    icon_name: 'Headphones',
    accent: 'cyan',
    cover_image_url:
      'https://images.unsplash.com/photo-1596524430615-b46475ddff6e?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Autonomous Tier-1 Support & Shopify/Stripe Voice AI | Abimbola.AI',
    metaDescription:
      'Resolve order tracking, returns, subscription pauses, and billing care autonomously via live Shopify, Stripe, and Zendesk API tool calls.',
    headline: 'Autonomous Tier-1 Voice Support & Live API Resolution',
    subhead:
      'Resolve order tracking, subscription changes, account troubleshooting, and refund eligibility in real time via API—escalating edge cases to human agents with full context.',
    bottleneckEyebrow: 'Why Support Queues Spike and Drive Customer Churn',
    bottleneckTitle: 'The Tier-1 Support Queue Bottleneck',
    problem:
      'Support queues spike unpredictably around product launches, holidays, and outages. Customers hate waiting 18 minutes on hold just to check an order status, reschedule a delivery, or reset account access—driving up churn and support payroll.',
    imageAlt:
      'E-commerce and SaaS voice support pipeline connecting caller authentication to live Shopify, Stripe, and Zendesk API tool calls',
    imageCaptionTitle: 'Live API Support Resolution Layer',
    imageCaptionText:
      'Authenticates callers, executes approved Shopify/Stripe account actions mid-call, and escalates edge cases with full Zendesk context.',
    workflowsTitle: 'High-Impact Support & CX Workflows',
    workflowsSubtitle:
      'Live order lookups, SaaS billing care, and sentiment-aware VIP escalation wired into your helpdesk.',
    architectureTitle: 'Autonomous Support Execution Architecture',
    architectureSubtitle:
      'How inbound customer calls authenticate, invoke backend APIs, and escalate seamlessly to Tier-2.',
    deepDive: {
      title: 'Real Action-Taking Support, Not Just FAQ Reading',
      paragraphs: [
        'Legacy voice bots fail because they can only recite static help-center articles; the moment a caller asks "Where is my order #48291?" or "Pause my subscription for a month," they dump the caller back into a human queue to repeat everything from scratch.',
        'Our Customer Support Voice AI integrates directly with Shopify, Stripe, Zendesk, Intercom, and internal REST/GraphQL APIs via secure tool calls. During a live phone call, it authenticates the customer via caller ID or SMS OTP, looks up live order/account records, executes approved actions (address updates, RMA labels, subscription pauses), and passes complex escalations to Tier-2 humans with a complete summary.',
      ],
    },
    scenarios: [
      {
        title: 'Live Order Tracking, Returns & Address Updates',
        trigger: 'Customer calls asking why package #88412 has not arrived or needs a return label.',
        action:
          'Queries Shopify/carrier API live during the call, reads real-time transit status, or texts a prepaid RMA label.',
        outcome: 'Resolved in under 45 seconds without touching the human ticket queue.',
      },
      {
        title: 'SaaS Account Troubleshooting & Billing Care',
        trigger: 'Subscriber calls regarding an invoice charge, seat adjustment, or login lock.',
        action:
          'Verifies identity via SMS code, checks Stripe billing state, resends invoice PDF, or triggers guided reset.',
        outcome: 'Instant 24/7 resolution and higher CSAT scores.',
      },
      {
        title: 'Sentiment-Aware VIP & Escalation Handoff',
        trigger: 'Caller expresses frustration or reports a complex defective-hardware edge case.',
        action:
          'Detects frustrated tone or policy threshold, creates a prioritized Zendesk ticket, and warm-transfers to Tier-2.',
        outcome:
          'Human agent greets caller already knowing their account ID, issue, and troubleshooting history.',
      },
    ],
    sampleDialogue: {
      context: 'Inbound e-commerce support call with live Shopify & carrier API lookup',
      agentName: 'Lumina Gear Support (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hi Jordan! Thanks for calling Lumina Gear automated support—I recognize your number linked to order #49210. Are you calling about the trail pack shipment, or something else today?',
        },
        {
          speaker: 'Caller',
          text: 'Yes, that order! We leave for Colorado Friday and tracking has not updated since yesterday.',
        },
        {
          speaker: 'AI',
          text: 'Let me check the live UPS scan for #49210 right now... Good news: it cleared the Denver hub twenty minutes ago and is scheduled for delivery tomorrow by 4:00 PM.',
        },
        {
          speaker: 'Caller',
          text: 'Oh thank goodness! Can you also text me that tracking link?',
        },
        {
          speaker: 'AI',
          text: 'Just sent the live UPS tracking link to your mobile ending in 4419. Anything else I can help get ready for your trip?',
        },
        {
          speaker: 'Caller',
          text: 'That was everything—super helpful, thank you!',
        },
      ],
    },
    features: [
      'Caller-ID lookup & optional SMS OTP account verification',
      'Live mid-call API tool calls to Shopify, Stripe & ERPs',
      'Autonomous RMA return labels, subscription pauses & reschedules',
      'Knowledge-base RAG grounded strictly in your official docs',
      'Real-time caller sentiment detection & VIP escalation rules',
      'Warm human handoff with full Zendesk / Intercom ticket context',
    ],
    flow: [
      {
        step: 'Instant Greeting & Caller Match',
        desc: 'Answers in <1 second, matches phone number to CRM/order profile, and verifies identity when needed.',
      },
      {
        step: 'Live Backend Tool Execution',
        desc: 'Queries shipping carriers, billing APIs, or product docs in milliseconds while conversing naturally.',
      },
      {
        step: 'Autonomous Resolution or Action',
        desc: 'Completes approved account updates, sends SMS confirmation links, and verifies caller satisfaction.',
      },
      {
        step: 'Context-Rich Human Escalation',
        desc: 'If policy requires human review, transfers smoothly with an auto-generated ticket summary.',
      },
    ],
    results: [
      { stat: '70%', label: 'Tier-1 calls auto-resolved' },
      { stat: '<30s', label: 'Average resolution time' },
      { stat: '24/7', label: 'Zero-queue phone coverage' },
    ],
    integrations: [
      'Zendesk',
      'Shopify',
      'Intercom',
      'Gorgias',
      'Stripe',
      'Salesforce Service Cloud',
    ],
    faqs: [
      {
        question: 'How do you verify a caller’s identity before letting the AI touch Shopify or Stripe data?',
        answer:
          'Read-only order checks can match caller ID plus ZIP/order number, while sensitive actions (refunds, address updates, subscription pauses) trigger an instant SMS one-time passcode (OTP) verification before the backend tool executes.',
      },
      {
        question: 'What prevents the support agent from promising refunds outside our policy?',
        answer:
          'Refund eligibility, return windows, and credit thresholds are evaluated deterministically by your backend API/n8n middleware—not left to LLM guesswork—so the agent only offers actions approved by business rules.',
      },
      {
        question: 'When a caller gets frustrated or asks for a human, how does escalation work?',
        answer:
          'The assistant detects escalation phrases or negative sentiment, logs a prioritized Zendesk/Gorgias/Intercom ticket with full account history, and warm-transfers to Tier-2 with a concise summary.',
      },
      {
        question: 'How long does it take to launch a Tier-1 support voice system?',
        answer:
          'Most Shopify, SaaS, and e-commerce support integrations go live in 2 to 4 weeks, covering API authentication, OTP verification, knowledge-base grounding, and escalation testing.',
      },
    ],
  },
  {
    industry_slug: 'sales',
    name: 'Sales Automation',
    categoryTag: 'Outbound SDR & Pipeline Acceleration',
    icon_name: 'PhoneOutgoing',
    accent: 'blue',
    cover_image_url:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Outbound AI SDR & Instant Inbound Pipeline Automation | Abimbola.AI',
    metaDescription:
      'Deploy sub-5s inbound demo callbacks, stalled-pipeline reactivation, and MEDDIC qualification wired into HubSpot, Salesforce, and AE calendars.',
    headline: 'Autonomous AI SDRs for Instant Inbound & Outbound Pipeline',
    subhead:
      'Call every demo request, pricing-page lead, and outbound list in seconds—handling objections naturally, qualifying ICP & MEDDIC criteria, and filling AE calendars.',
    bottleneckEyebrow: 'Why Inbound Marketing Leads Cool Off Before First Dial',
    bottleneckTitle: 'The SDR Speed-to-Lead & Follow-Up Bottleneck',
    problem:
      'B2B and high-ticket B2C sales teams lose pipeline in the gap between marketing capture and human dial: SDRs spend most of their day hitting voicemails, researching tabs, and manually logging dispositions while high-intent prospects go cold.',
    imageAlt:
      'Sales automation workflow connecting inbound demo requests and CRM lists to AI SDR dialing, SMS fallback, and Account Executive calendar routing',
    imageCaptionTitle: 'AI SDR & Revenue Pipeline Engine',
    imageCaptionText:
      'Fires instant callbacks on pricing/demo forms, coordinates voice + SMS cadences, and logs MEDDIC notes straight into HubSpot or Salesforce.',
    workflowsTitle: 'High-Impact Sales Pipeline Workflows',
    workflowsSubtitle:
      'Instant demo-form callbacks, closed-lost revival, and post-conference badge follow-up.',
    architectureTitle: 'Sales Pipeline Execution Architecture',
    architectureSubtitle:
      'From funnel webhook to ICP qualification, objection handling, and round-robin AE booking.',
    deepDive: {
      title: 'Scaling Consistent, Zero-Latency Outbound & Inbound Qualification',
      paragraphs: [
        'Hiring, ramping, and managing an outbound SDR pod takes months and tens of thousands per rep—yet call blocks still only happen a few hours a day. Meanwhile, warm demo-request or lead-magnet prospects contacted after 30 minutes convert at a fraction of immediate callbacks.',
        'Our Sales Automation Voice AI acts as an always-on SDR engine: it triggers instant callbacks on inbound funnel events, executes structured multi-touch follow-up cadences paired with SMS, navigates common objections ("send me an email," "we already use a vendor," "bad timing") with dynamic playbooks, and books qualified discovery meetings straight onto Account Executive calendars.',
      ],
    },
    scenarios: [
      {
        title: 'Instant Demo-Form & Lead-Magnet Callback',
        trigger: 'Prospect downloads an ROI calculator or requests pricing on your website.',
        action:
          'Calls within 5 seconds while your brand is still open on their screen, qualifies team size & use case, and books an AE.',
        outcome: 'Higher live connect volume from existing marketing spend with zero manual dialing lag.',
      },
      {
        title: 'Closed-Lost & Stalled Pipeline Revival',
        trigger: '90+ days since a deal stalled on timing or budget in HubSpot/Salesforce.',
        action:
          'Checks in conversationally referencing their prior evaluation notes to see if priorities reopened this quarter.',
        outcome: 'Dormant CRM opportunities recycled into active AE meetings automatically.',
      },
      {
        title: 'High-Intent Event & Trade-Show Badge Follow-Up',
        trigger: '400 booth scans uploaded at the end of a conference day.',
        action:
          'Calls every attendee the next morning referencing the conference to schedule post-show product walkthroughs.',
        outcome: '100% of event leads contacted within 24 hours before competitors even upload CSVs.',
      },
    ],
    sampleDialogue: {
      context: 'Outbound SDR call 8 seconds after a visitor completes an ROI calculator',
      agentName: 'NexaCloud Sales Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hi Devon, this is the automated sales assistant at NexaCloud—saw you just ran our workflow ROI estimate for a 15-seat team. Did those numbers line up with what you expected?',
        },
        {
          speaker: 'Caller',
          text: 'Honestly yes, we are missing a lot of inbound leads after 5 PM right now.',
        },
        {
          speaker: 'AI',
          text: 'After-hours leakage is usually the biggest quick win. What CRM are your 15 reps working out of today?',
        },
        {
          speaker: 'Caller',
          text: 'Everything is in HubSpot Sales Hub.',
        },
        {
          speaker: 'AI',
          text: 'We have a native two-way HubSpot integration. Let us get you a 20-minute live build walkthrough with our solutions architect—does tomorrow at 11:00 AM or Thursday at 2:00 PM Eastern work better?',
        },
        {
          speaker: 'Caller',
          text: 'Thursday at 2:00 PM Eastern works.',
        },
      ],
    },
    features: [
      'Sub-5-second speed-to-lead dialing from forms, ads & calculators',
      'Dynamic objection-handling playbooks trained on top closers',
      'MEDDIC / ICP qualification before unlocking AE calendar slots',
      'Live warm-transfer with whispered prospect summary for hot buyers',
      'Coordinated voice + SMS follow-up cadences for missed calls',
      'Automatic CRM stage, call disposition & recording sync',
    ],
    flow: [
      {
        step: 'Funnel Signal or Campaign Trigger',
        desc: 'Fires immediately on form submit, pricing-page webhook, or scheduled CRM outbound list.',
      },
      {
        step: 'Conversational Pitch & Objection Navigation',
        desc: 'Opens with personalized context and handles brush-offs naturally with low-latency turn detection.',
      },
      {
        step: 'Qualification & Scoring',
        desc: 'Confirms ICP fit—team size, tech stack, timeline, and decision authority.',
      },
      {
        step: 'AE Calendar Booking or Hot Transfer',
        desc: 'Books round-robin AE meetings with calendar invites or transfers ready buyers live.',
      },
    ],
    results: [
      { stat: '5x', label: 'More prospects reached live' },
      { stat: '<5s', label: 'Inbound speed to lead' },
      { stat: '32%', label: 'Qualified meeting set rate' },
    ],
    integrations: [
      'HubSpot',
      'Salesforce',
      'GoHighLevel',
      'Close CRM',
      'Pipedrive',
      'Chili Piper / Calendly',
    ],
    faqs: [
      {
        question: 'How does an AI SDR handle prospects who say "just send me an email" or "I’m busy"?',
        answer:
          'Playbooks are trained to respect the prospect’s time—never bulldozing or looping. It asks one concise qualifying question, confirms the best email or SMS channel, dispatches tailored info immediately, and sets a CRM follow-up task.',
      },
      {
        question: 'Can it pair outbound voice calls with automated SMS follow-ups when calls go to voicemail?',
        answer:
          'Yes. Unanswered dials automatically trigger personalized A2P 10DLC SMS follow-ups and multi-day retry cadences synced with HubSpot, Salesforce, or GoHighLevel.',
      },
      {
        question: 'How does round-robin AE routing work once a lead qualifies?',
        answer:
          'We integrate directly with Chili Piper, Calendly, Cal.com, or HubSpot Meetings so qualified prospects book into territory-matched or round-robin AE calendars with complete qualification notes.',
      },
      {
        question: 'What is the deployment timeline for an inbound/outbound AI SDR system?',
        answer:
          'Most sales pipeline systems launch in 2 to 4 weeks—including CRM stage mapping, objection playbooks, SHAKEN/STIR telephony setup, and QA call simulations.',
      },
    ],
  },
  {
    industry_slug: 'ivr',
    name: 'Interactive Voice Response',
    categoryTag: 'Conversational Telephony & Smart Routing',
    icon_name: 'MessageSquare',
    accent: 'cyan',
    cover_image_url:
      'https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Conversational IVR & Smart SIP Phone Routing AI | Abimbola.AI',
    metaDescription:
      'Replace rigid touch-tone phone trees with natural-language IVR routing over Twilio, 3CX, RingCentral, and Zoom Phone—cutting misrouted transfers.',
    headline: 'Conversational IVR 2.0 — Kill "Press 1 for Sales" Forever',
    subhead:
      'Replace rigid touch-tone phone trees with natural-language voice routing that understands caller intent in one sentence, resolves routine requests, and eliminates misrouted transfers.',
    bottleneckEyebrow: 'Why Rigid Touch-Tone Menus Drop High-Intent Callers',
    bottleneckTitle: 'The Legacy Phone-Tree Bottleneck',
    problem:
      'Multi-level DTMF phone menus ("Press 1 for..., Press 4 for...") frustrate callers, cause high hang-up rates, and still misroute 30%+ of calls—forcing customers to repeat their story across three departments.',
    imageAlt:
      'Conversational IVR telephony architecture routing SIP calls via natural-language intent classification into 3CX, RingCentral, and Twilio queues',
    imageCaptionTitle: 'Conversational IVR & SIP Routing Engine',
    imageCaptionText:
      'Connects over Twilio Elastic SIP, 3CX, or RingCentral to classify intent in one spoken sentence and warm-transfer with context.',
    workflowsTitle: 'High-Impact Conversational IVR Workflows',
    workflowsSubtitle:
      'Multi-location reception, self-service SMS link deflection, and context-attached SIP department transfers.',
    architectureTitle: 'SIP & Conversational Routing Architecture',
    architectureSubtitle:
      'Drop-in telephony routing with zero changes to your published business phone numbers.',
    deepDive: {
      title: 'From Rigid Touch-Tone Trees to Intent-Aware Voice Reception',
      paragraphs: [
        'Legacy PBX phone trees force callers to guess which internal department owns their problem. Callers mash "0" to escape the maze, overwhelming front-desk receptionists and landing billing questions in the sales queue.',
        'Conversational IVR 2.0 greets every caller in natural speech: "How can I help you today?" Callers speak normally—even interrupting mid-sentence (barge-in)—and the AI classifies intent, answers hours/location/status questions directly, or SIP-transfers the call to the exact specialist extension with a screen-pop summary.',
      ],
    },
    scenarios: [
      {
        title: 'Multi-Location & Multi-Department Smart Reception',
        trigger: 'Caller dials the main corporate or clinic switchboard.',
        action:
          'Understands free-form requests ("I need to reschedule my Austin appointment and check parking") in a single turn.',
        outcome: 'Answers the parking question immediately and routes directly to the Austin scheduling queue.',
      },
      {
        title: 'Self-Service Status, Balance & FAQ Deflection',
        trigger: 'Routine calls asking about business hours, application status, or invoice portals.',
        action:
          'Resolves informational queries conversationally and texts helpful self-service links on request.',
        outcome: 'Substantially fewer repetitive status calls hitting human extensions.',
      },
      {
        title: 'Zero-Repeat Warm SIP Department Transfer',
        trigger: 'Caller needs a specialized billing, VIP, or technical engineering desk.',
        action:
          'Captures account ID and issue summary once, then SIP-transfers with webhook context to the agent desktop.',
        outcome: 'Zero cold transfers and dramatically shorter average handle time (AHT).',
      },
    ],
    sampleDialogue: {
      context: 'Main switchboard call replacing a 6-option legacy touch-tone menu',
      agentName: 'Metro Smart Switchboard (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Welcome to Metro Health Partners. You can speak naturally—how can I direct your call or help you today?',
        },
        {
          speaker: 'Caller',
          text: 'Hi, I need to get a copy of my MRI imaging sent over to my orthopedic specialist.',
        },
        {
          speaker: 'AI',
          text: 'I can get you straight to Medical Records for imaging release—no phone menu needed. Was your MRI completed at our Downtown or Northside imaging center?',
        },
        {
          speaker: 'Caller',
          text: 'At the Northside center last Tuesday.',
        },
        {
          speaker: 'AI',
          text: 'Got it. Would you also like me to text you our 60-second online release form link right now in case you want instant electronic transfer, or connect you live to Northside Records?',
        },
        {
          speaker: 'Caller',
          text: 'Oh, text me the instant online form—that is way easier!',
        },
      ],
    },
    features: [
      'Natural-language intent classification in a single spoken sentence',
      'Sub-second barge-in & interruption handling over SIP / PSTN',
      'Direct self-service resolution + instant SMS link deflection',
      'Multi-location, skill-based & business-hours routing logic',
      'SIP REFER / warm transfer with CRM & CTI screen-pop payload',
      'Drop-in compatibility with Twilio, RingCentral, Zoom Phone & 3CX',
    ],
    flow: [
      {
        step: 'Caller Dials Existing Business Number',
        desc: 'Connects over SIP trunk or call forwarding with zero changes to your published phone numbers.',
      },
      {
        step: 'Open-Ended Natural Greeting',
        desc: 'Caller states what they need in plain speech instead of listening to a 45-second button menu.',
      },
      {
        step: 'Self-Serve or Intent Classification',
        desc: 'Resolves routine requests directly via API/SMS or identifies the exact target skill group.',
      },
      {
        step: 'Context-Attached SIP Handoff',
        desc: 'Routes complex calls to the right specialist first try with caller context attached.',
      },
    ],
    results: [
      { stat: '80%', label: 'Routine inquiry self-service' },
      { stat: '60%', label: 'Fewer misrouted transfers' },
      { stat: '4.8★', label: 'Caller experience rating' },
    ],
    integrations: [
      'Twilio Elastic SIP',
      'Telnyx',
      '3CX SIP',
      'RingCentral',
      'Zoom Phone',
      'Webhooks / REST CTI',
    ],
    faqs: [
      {
        question: 'Do we have to change our existing business phone numbers or rip out 3CX / RingCentral?',
        answer:
          'No. Conversational IVR connects cleanly via Twilio/Telnyx SIP trunking or call forwarding in front of 3CX, RingCentral, Zoom Phone, or Five9—keeping every published phone number intact.',
      },
      {
        question: 'How does SIP REFER / warm transfer pass caller context to our internal extensions?',
        answer:
          'Before transferring, our middleware sends the caller’s captured intent, account ID, and concise transcript summary via SIP headers, CTI webhook, or Slack/CRM screen-pop—or whispers a brief directly to the receiving agent.',
      },
      {
        question: 'What happens if a caller speaks in noisy conditions or prefers pressing a key?',
        answer:
          'The routing layer supports acoustic noise suppression, barge-in detection, and optional DTMF fallback ("or press 0 for operator") so callers never get trapped in an infinite voice loop.',
      },
      {
        question: 'How long does it take to replace a legacy touch-tone IVR?',
        answer:
          'Most multi-department conversational IVR builds ship in 2 to 4 weeks—including call-tree mapping, SIP trunk configuration, business-hours rules, and live transfer testing.',
      },
    ],
  },
  {
    industry_slug: 'scheduling',
    name: 'Appointment Scheduling',
    categoryTag: 'Calendar Automation & No-Show Prevention',
    icon_name: 'Calendar',
    accent: 'violet',
    cover_image_url:
      'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=1200&auto=format&fit=crop',
    metaTitle: '24/7 AI Appointment Scheduling & Waitlist Recovery | Abimbola.AI',
    metaDescription:
      'Automate multi-provider voice booking, 30-second rescheduling, timezone handling, and waitlist backfill across Google Calendar, Cal.com, and Outlook.',
    headline: '24/7 Voice Appointment Booking, Rescheduling & No-Show Recovery',
    subhead:
      'Check real-time availability across staff calendars, handle timezones and buffer rules automatically, confirm upcoming visits, and backfill last-minute cancellations.',
    bottleneckEyebrow: 'Why Service Businesses Lose Revenue to Unfilled Slots',
    bottleneckTitle: 'The Phone-Tag & No-Show Bottleneck',
    problem:
      'Clinics, med-spas, dealerships, and service firms lose 15–30% of revenue to unbooked after-hours calls, phone-tag scheduling friction, and unconfirmed no-shows that leave expensive provider chairs and bays empty.',
    imageAlt:
      'Voice scheduling automation linking multi-provider Google Calendar, Cal.com, and Outlook availability with SMS reminders and waitlist backfill',
    imageCaptionTitle: 'Multi-Calendar Voice Scheduling Engine',
    imageCaptionText:
      'Checks real-time free/busy windows across staff calendars, enforces buffer rules, and automatically backfills cancellations.',
    workflowsTitle: 'High-Impact Scheduling & Retention Workflows',
    workflowsSubtitle:
      'Multi-provider booking, 30-second voice rescheduling, and proactive no-show recovery.',
    architectureTitle: 'Calendar Sync & Waitlist Architecture',
    architectureSubtitle:
      'Real-time free/busy checks, timezone normalization, and automated confirmation loops.',
    deepDive: {
      title: 'Full-Lifecycle Calendar Management Over the Phone',
      paragraphs: [
        'Static booking links only convert prospects who want to self-schedule online; millions of high-value clients still pick up the phone to ask a quick question before committing to an appointment time, or call in while driving to move an existing slot.',
        'Our Scheduling Voice AI reads live availability across Google Calendar, Outlook/Microsoft 365, Calendly, Cal.com, Acuity, or practice-management calendars, negotiates natural time preferences ("anything Thursday afternoon after 3?"), enforces appointment-type durations and buffer rules, and runs proactive 24-hour confirmation & waitlist-backfill calls.',
      ],
    },
    scenarios: [
      {
        title: 'Inbound Multi-Provider Appointment Booking',
        trigger: 'Client calls to book a consultation, demo, or treatment session.',
        action:
          'Matches service type to required duration & provider availability, negotiates preferred day/time, and locks the slot.',
        outcome: 'Calendar invite + SMS confirmation sent before the call even ends.',
      },
      {
        title: 'Frictionless Voice Rescheduling & Cancellations',
        trigger: 'Existing client calls running late or needing to move tomorrow’s 10 AM slot.',
        action:
          'Locates their existing booking by phone number, frees up the old slot, and moves them into the next open window.',
        outcome: 'Zero front-desk interruption and open slot immediately available for waitlist backfill.',
      },
      {
        title: 'Proactive Confirmation & No-Show Prevention',
        trigger: '24 hours before high-value scheduled appointments.',
        action:
          'Places a brief confirmation call/SMS check; if the client cannot make it, reschedules on the spot.',
        outcome: 'Sharp drop in unannounced no-shows and empty provider hours.',
      },
    ],
    sampleDialogue: {
      context: 'Inbound call to reschedule an existing consultation and check afternoon slots',
      agentName: 'Elevate Scheduling Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hi Rachel! Thanks for calling Elevate Wellness automated scheduling—I see you have a 60-minute consultation booked tomorrow at 10:00 AM. Are you calling about that visit?',
        },
        {
          speaker: 'Caller',
          text: 'Yes, a work meeting came up tomorrow morning. Do you have anything Thursday afternoon instead?',
        },
        {
          speaker: 'AI',
          text: 'No problem at all—let me check Thursday afternoon for a 60-minute slot... I have 2:00 PM or 4:15 PM open with Dr. Miller. Would either of those work?',
        },
        {
          speaker: 'Caller',
          text: '4:15 PM on Thursday is perfect.',
        },
        {
          speaker: 'AI',
          text: 'All set! I have moved your appointment from tomorrow morning to Thursday at 4:15 PM and sent an updated calendar invite and text confirmation.',
        },
        {
          speaker: 'Caller',
          text: 'That took thirty seconds—thank you!',
        },
      ],
    },
    features: [
      'Real-time multi-calendar availability & conflict checking',
      'Automatic timezone detection & appointment-duration rules',
      'Instant caller lookup for 30-second reschedules & cancellations',
      '24-hour voice + SMS confirmation & prep-instruction reminders',
      'Automated waitlist outreach to backfill canceled slots',
      'Missed-appointment recovery calls to rebook no-shows',
    ],
    flow: [
      {
        step: 'Caller & Service Identification',
        desc: 'Recognizes returning callers by phone number or asks new callers which appointment type they need.',
      },
      {
        step: 'Live Calendar Slot Negotiation',
        desc: 'Queries real-time free/busy windows with buffer rules and offers natural time options.',
      },
      {
        step: 'Instant Booking & Invite Dispatch',
        desc: 'Writes the event directly to your calendar system and sends SMS/email confirmation.',
      },
      {
        step: 'Confirmation & Waitlist Loop',
        desc: 'Confirms attendance ahead of time and automatically fills any freed-up cancellations.',
      },
    ],
    results: [
      { stat: '45%', label: 'More appointments captured' },
      { stat: '70%', label: 'Reduction in no-shows' },
      { stat: '24/7', label: 'Live booking & rescheduling' },
    ],
    integrations: [
      'Google Calendar',
      'Cal.com (Self-Hosted)',
      'Calendly',
      'Microsoft Outlook 365',
      'GoHighLevel',
      'Acuity Scheduling',
    ],
    faqs: [
      {
        question: 'How does the scheduling engine prevent double-bookings across multiple staff calendars?',
        answer:
          'Availability checks query live free/busy windows with atomic booking confirmation and service-specific buffer rules (e.g., 15-minute prep gaps), ensuring two concurrent callers never claim the same slot.',
      },
      {
        question: 'Can we run this on self-hosted Cal.com instead of paying per-seat SaaS scheduling fees?',
        answer:
          'Yes. We regularly deploy self-hosted Cal.com alongside n8n and PostgreSQL via Docker/Dokploy, or connect natively to Google Calendar, Microsoft 365, Calendly, and GoHighLevel.',
      },
      {
        question: 'How does automated waitlist backfill work when someone cancels?',
        answer:
          'The moment a caller cancels or moves a slot, a webhook checks waitlisted clients matching that service type and triggers an automated SMS or outbound voice offer to fill the vacated window.',
      },
      {
        question: 'How long does it take to deploy a 24/7 scheduling system?',
        answer:
          'Most multi-calendar booking and reminder workflows go live in 2 to 4 weeks—including timezone normalization, cancellation policies, and SMS/email invite testing.',
      },
    ],
  },
  {
    industry_slug: 'crm-integration',
    name: 'CRM & ERP Integration',
    categoryTag: 'Data Pipelines, Middleware & RevOps Sync',
    icon_name: 'Database',
    accent: 'emerald',
    cover_image_url:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Two-Way CRM, ERP & Webhook Automation Architecture | Abimbola.AI',
    metaDescription:
      'Connect HubSpot, Salesforce, Pipedrive, QuickBooks, Xero, and self-hosted n8n stacks with HMAC-verified webhooks, JSON validation, and zero manual entry.',
    headline: 'Two-Way CRM, ERP & Webhook Connectivity for Every Workflow',
    subhead:
      'Turn unstructured calls, storefront orders, and form events into clean, validated JSON—updating CRM stages, syncing QuickBooks/Xero invoices, and triggering fault-tolerant automations.',
    bottleneckEyebrow: 'Why Disconnected CRMs and ERPs Leak Revenue Daily',
    bottleneckTitle: 'The Fragmented CRM & ERP Data Bottleneck',
    problem:
      'Even strong sales and ops teams stall when reps forget to log notes, brittle zaps drop webhook payloads silently, or accounting and inventory systems fall out of sync—creating duplicate records, billing delays, and hours of weekly spreadsheet cleanup.',
    imageAlt:
      'Two-way CRM and ERP integration architecture linking HubSpot, Salesforce, QuickBooks, and Xero through self-hosted n8n and PostgreSQL staging tables',
    imageCaptionTitle: 'Bi-Directional CRM & ERP Sync Architecture',
    imageCaptionText:
      'Validates payloads via strict JSON schemas and HMAC webhooks, staging clean writes across HubSpot, Salesforce, QuickBooks, and Xero.',
    workflowsTitle: 'High-Impact CRM & ERP Sync Workflows',
    workflowsSubtitle:
      'Pre-call context hydration, strict schema extraction, and multi-system finance/inventory orchestration.',
    architectureTitle: 'Fault-Tolerant Middleware & Sync Architecture',
    architectureSubtitle:
      'Self-hosted n8n, PostgreSQL/Supabase staging tables, HMAC verification, and dead-letter retries.',
    deepDive: {
      title: 'Operational Systems Wired Directly Into Your System of Record',
      paragraphs: [
        'Point-to-point no-code zaps break silently the moment an upstream API field changes or a rate limit triggers—leaving duplicate contacts in HubSpot, missing invoices in QuickBooks or Xero, and stale deal stages across your pipeline.',
        'We architect bi-directional middleware pipelines using certified n8n engineering, PostgreSQL/Supabase staging databases with custom RPC functions, HMAC-verified webhooks, and native REST/GraphQL connectors. Your voice agents, storefronts, and ops teams READ live customer/inventory context in milliseconds and WRITE schema-validated updates with automatic dead-letter retries and alerting.',
      ],
    },
    scenarios: [
      {
        title: 'Pre-Call CRM Context Hydration',
        trigger: 'Inbound or outbound call connects with an existing phone number.',
        action:
          'Fetches contact owner, lifecycle stage, last purchase, and open ticket status in <200ms to personalize the interaction.',
        outcome: 'Every customer is greeted with full account context and zero repetitive questions.',
      },
      {
        title: 'Post-Call & Event Structured Schema Extraction',
        trigger: 'Voice call, web form, or checkout event finishes.',
        action:
          'Extracts typed JSON fields (scope, timeline, product interest, disposition, invoice line items) and validates them against strict schemas.',
        outcome: '100% clean CRM property updates, deal stage progression, and automated task creation.',
      },
      {
        title: 'Downstream ERP, Invoicing & Ops Orchestration',
        trigger: 'Deal closes or an AI workflow marks a quote as approved.',
        action:
          'Fires idempotent webhooks to create invoices in QuickBooks/Xero, sync Shopify/Odoo inventory, and post a Slack deal alert.',
        outcome: 'End-to-end revenue operations execute in seconds with zero copy-pasting or duplicate records.',
      },
    ],
    sampleDialogue: {
      context: 'Live mid-call ERP inventory check + automated HubSpot deal & quote sync',
      agentName: 'Atlas Supply Ops Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Hi Carlos, welcome back to Atlas Supply—I see your last pallet order for 3/4-inch copper fittings shipped last month. Looking to restock or quote a new job?',
        },
        {
          speaker: 'Caller',
          text: 'Need to check if you have 400 units of SKU CP-750 in stock at the Dallas warehouse for Friday pickup.',
        },
        {
          speaker: 'AI',
          text: 'Checking live Dallas warehouse inventory on CP-750 now... We have 620 units on the shelf at your contractor tier of $4.80 per unit.',
        },
        {
          speaker: 'Caller',
          text: 'Awesome, can you put a 24-hour hold on 400 units and send the quote to my email?',
        },
        {
          speaker: 'AI',
          text: 'Done—reserved 400 units of CP-750 under your Atlas account and emailed quote #Q-9042 to carlos@texmech.com, plus notified your rep Sam.',
        },
        {
          speaker: 'Caller',
          text: 'Spot on, appreciate it!',
        },
      ],
    },
    features: [
      'Sub-200ms pre-call CRM & ERP context lookup on caller ID or account ID',
      'Strict JSON-schema validation & idempotency keys to prevent duplicates',
      'Two-way HubSpot, Salesforce, Pipedrive, Zoho & GoHighLevel sync',
      'Automated QuickBooks, Xero, Odoo & Shopify inventory/invoice pipelines',
      'Self-hosted n8n + PostgreSQL/Supabase staging & dead-letter retry queues',
      'HMAC webhook signature verification with real-time failure alerting',
    ],
    flow: [
      {
        step: 'HMAC Verification & Staging',
        desc: 'Inbound CRM, ERP, or voice webhooks are cryptographically verified and logged into PostgreSQL/Supabase staging tables.',
      },
      {
        step: 'Schema Validation & Deduplication',
        desc: 'Enforces strict JSON typing, normalizes phone/email keys, and checks idempotency before mutating production records.',
      },
      {
        step: 'Bi-Directional API Sync',
        desc: 'Updates HubSpot, Salesforce, QuickBooks, Xero, or Shopify in sync while respecting API rate limits and backoff rules.',
      },
      {
        step: 'Dead-Letter Recovery & Alerts',
        desc: 'If a third-party API hiccups at 2:00 AM, failed payloads are logged, auto-retried, and surfaced cleanly to Slack/email.',
      },
    ],
    results: [
      { stat: '100%', label: 'Events logged with zero manual entry' },
      { stat: '99.2%', label: 'Structured schema accuracy' },
      { stat: '10hrs', label: 'Admin saved per rep weekly' },
    ],
    integrations: [
      'HubSpot',
      'Salesforce',
      'Pipedrive / Zoho',
      'QuickBooks / Xero',
      'n8n (Self-Hosted)',
      'PostgreSQL / Supabase',
      'Shopify / Odoo',
    ],
    faqs: [
      {
        question: 'Why use self-hosted n8n and PostgreSQL instead of Zapier for CRM & ERP syncs?',
        answer:
          'Usage-metered Zapier chains become expensive fast at scale and silently drop payloads on complex multi-step branching. Self-hosted n8n paired with PostgreSQL/Supabase staging tables gives you full data ownership, idempotency, dead-letter retries, and flat predictable VPS costs.',
      },
      {
        question: 'How do you prevent duplicate contacts or double-billed invoices in QuickBooks and Xero?',
        answer:
          'Every sync pipeline uses deterministic idempotency keys, external-ID mapping tables in PostgreSQL, and upsert-only patterns—so webhook retries never create duplicate HubSpot deals or duplicate accounting invoices.',
      },
      {
        question: 'What happens when a third-party CRM or ERP API goes down overnight?',
        answer:
          'Instead of silently failing, our error-handling workflows catch non-2xx responses, persist the raw payload to a dead-letter table, run exponential-backoff retries, and send an actionable Slack/email alert if manual intervention is ever needed.',
      },
      {
        question: 'How long does a CRM and ERP integration project typically take?',
        answer:
          'Most two-way CRM, accounting, and middleware builds ship in 2 to 4 weeks—including data schema audit, staging database setup, HMAC security, and end-to-end payload QA.',
      },
    ],
  },
  {
    industry_slug: 'multi-language',
    name: 'Multi-Language Support',
    categoryTag: 'Global Voice CX & Real-Time Localization',
    icon_name: 'Globe',
    accent: 'rose',
    cover_image_url:
      'https://images.unsplash.com/photo-1526280760714-f9e8b26f318f?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Multilingual 30+ Language AI Voice Agents & Bilingual CRM | Abimbola.AI',
    metaDescription:
      'Serve Spanish, French, Portuguese, German, Arabic, and 30+ language callers natively with automatic mid-call switching and translated English CRM summaries.',
    headline: 'Fluent 30+ Language Voice Agents with Bilingual CRM Notes',
    subhead:
      'Detect a caller’s spoken language automatically in the first sentence, converse with native pronunciation and cultural nuance, and log English + native summaries to your team.',
    bottleneckEyebrow: 'Why Multilingual Callers Bounce on Legacy Lines',
    bottleneckTitle: 'The Global Language & Interpreter Bottleneck',
    problem:
      'Serving Spanish, French, Mandarin, Arabic, German, or Portuguese-speaking callers traditionally requires separate staffing rosters, expensive per-minute interpreter lines, and long hold queues—leaving diverse local and global markets underserved.',
    imageAlt:
      'Multilingual voice AI architecture detecting caller language mid-call and logging dual-language transcripts with English CRM summaries',
    imageCaptionTitle: '30+ Language Voice & Bilingual CRM Pipeline',
    imageCaptionText:
      'Switches languages seamlessly mid-call and writes clean English structured summaries alongside native transcripts.',
    workflowsTitle: 'High-Impact Multilingual Workflows',
    workflowsSubtitle:
      'Mid-call language detection, international time-zone coverage, and bilingual CRM logging.',
    architectureTitle: 'Multilingual Detection & Translation Architecture',
    architectureSubtitle:
      'Universal phone numbers, native neural voices, and clean English ops handoff.',
    deepDive: {
      title: 'Native Multilingual Fluency Without Separate Call-Center Teams',
      paragraphs: [
        'Third-party over-the-phone interpreter services charge steep per-minute fees and make every 3-minute call drag out to 10 awkward minutes. Worse, non-English leads on local service or healthcare websites frequently bounce when nobody on shift speaks their preferred language.',
        'Our Multi-Language Voice AI pairs multilingual speech recognition (ASR) with native neural voices across 30+ languages—automatically switching mid-call if a caller responds in Spanish, French, Portuguese, German, Hindi, Arabic, or Mandarin—while translating all extracted CRM notes and summaries cleanly into English for your operations team.',
      ],
    },
    scenarios: [
      {
        title: 'Automatic Mid-Call Language Detection & Switch',
        trigger: 'Caller dials your main English number and asks "¿Hablan español?" or starts speaking French.',
        action:
          'Switches voice and language model seamlessly in <500ms without transferring or hanging up.',
        outcome: 'Complete qualification or booking completed in the caller’s native language.',
      },
      {
        title: 'International Time-Zone Coverage',
        trigger: 'Prospects in LATAM, Europe, MENA, or APAC call outside US business hours.',
        action:
          'Answers 24/7 in regional native accents, qualifies enterprise inquiries, and books localized AE calendars.',
        outcome: 'Global pipeline expansion without opening overseas call centers.',
      },
      {
        title: 'Bilingual Transcript & English CRM Translation',
        trigger: 'Call conducted entirely in Spanish, Portuguese, or Mandarin concludes.',
        action:
          'Stores original-language transcript for QA AND writes a clean English structured summary into your CRM.',
        outcome: 'Monolingual internal teams can fulfill every international or bilingual order effortlessly.',
      },
    ],
    sampleDialogue: {
      context: 'Seamless mid-call switch from English greeting to fluent Spanish booking + English CRM sync',
      agentName: 'BrightSmile Bilingual Assistant (AI)',
      turns: [
        {
          speaker: 'AI',
          text: 'Thank you for calling BrightSmile Dental—how can I help you today?',
        },
        {
          speaker: 'Caller',
          text: 'Hola, disculpe—¿tienen a alguien que hable español para agendar una cita?',
        },
        {
          speaker: 'AI',
          text: '¡Claro que sí! Con mucho gusto le ayudo en español. ¿Busca agendar una limpieza general o tiene alguna molestia dental urgente?',
        },
        {
          speaker: 'Caller',
          text: 'Una limpieza y revisión para mi mamá esta semana por la tarde, por favor.',
        },
        {
          speaker: 'AI',
          text: 'Perfecto. Tenemos espacio este jueves a las 3:30 PM con la Dra. Gómez. ¿Le reservo ese horario y le envío la confirmación por mensaje de texto?',
        },
        {
          speaker: 'Caller',
          text: 'Sí, el jueves a las 3:30 PM está excelente. ¡Muchas gracias!',
        },
      ],
    },
    features: [
      'Automatic language detection & mid-call switching (<500ms)',
      'Native neural voices across 30+ languages & regional accents',
      'Accent-tolerant speech recognition for noisy mobile connections',
      'Dual-output logging: original transcript + English CRM summary',
      'Localized date, currency, address & honorific formatting',
      'Zero per-minute interpreter bridge fees or hold delays',
    ],
    flow: [
      {
        step: 'Universal Line Connection',
        desc: 'Caller dials your primary phone number or regional local DID from anywhere in the world.',
      },
      {
        step: 'Instant Language & Accent Match',
        desc: 'Detects spoken language automatically in the opening turn and adapts voice + grammar immediately.',
      },
      {
        step: 'Full Workflow Execution',
        desc: 'Completes qualification, support lookup, or calendar booking natively in that language.',
      },
      {
        step: 'Translated Operations Handoff',
        desc: 'Writes clean English fields + bilingual transcripts into your CRM so any team member can act on it.',
      },
    ],
    results: [
      { stat: '30+', label: 'Languages spoken natively' },
      { stat: '98%', label: 'Multilingual ASR accuracy' },
      { stat: 'Dual-Log', label: 'Native + English CRM sync' },
    ],
    integrations: [
      'ElevenLabs Multilingual',
      'Deepgram Nova',
      'Twilio Global Voice',
      'HubSpot',
      'Salesforce',
      'Zendesk',
    ],
    faqs: [
      {
        question: 'Can a caller start in English and switch to Spanish or French mid-sentence?',
        answer:
          'Yes. Multilingual ASR detects code-switching and language changes dynamically without forcing the caller to hang up or press a language selection key.',
      },
      {
        question: 'If our ops staff only speak English, how do they review non-English calls?',
        answer:
          'Post-call middleware saves both the verbatim native-language transcript for QA and a clean, structured English summary with extracted CRM fields and SMS confirmations.',
      },
      {
        question: 'Do the voices sound natural across regional dialects like Latin American vs. Castilian Spanish?',
        answer:
          'Yes. We pair region-appropriate neural voices (ElevenLabs / Deepgram / Retell) with localized phrasing, currency, and date formatting so callers hear natural speech rather than robotic translations.',
      },
      {
        question: 'How fast can a bilingual or multi-language line be deployed?',
        answer:
          'Most multilingual voice agents deploy in 2 to 4 weeks, covering native prompt localization, glossary tuning, dual-language CRM sync, and regional accent testing.',
      },
    ],
  },
  {
    industry_slug: 'custom-dashboards',
    name: 'Custom AI Dashboards',
    categoryTag: 'Voice Telemetry, QA & ROI Analytics',
    icon_name: 'BarChart',
    accent: 'rose',
    cover_image_url:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop',
    metaTitle: 'Custom Voice AI Telemetry, QA Scoring & ROI Dashboards | Abimbola.AI',
    metaDescription:
      'Build Next.js & Supabase analytics portals for live call outcomes, 100%-call LLM QA scoring, objection trends, and real-time cost-per-booking attribution.',
    headline: 'Real-Time Voice AI Telemetry, QA Scoring & Attribution Dashboards',
    subhead:
      'Monitor live call outcomes, booking rates, per-minute unit costs, caller sentiment, and top objections in custom executive dashboards built for your exact KPIs.',
    bottleneckEyebrow: 'Why Platform Logs Hide True Automation ROI',
    bottleneckTitle: 'The Voice Telemetry & QA Visibility Bottleneck',
    problem:
      'Default voice-platform logs only show raw call durations and technical webhooks—leaving founders, agencies, and ops leaders blind to true booking conversion rates, cost-per-qualified-appointment, objection trends, and prompt regressions.',
    imageAlt:
      'Custom Next.js and Supabase telemetry dashboard aggregating Retell, Vapi, and Twilio call webhooks into QA scores and revenue attribution charts',
    imageCaptionTitle: 'Voice AI Telemetry & QA Portal',
    imageCaptionText:
      'Ingests end-of-call webhooks into PostgreSQL/Supabase for searchable transcripts, 100%-call QA scoring, and live ROI attribution.',
    workflowsTitle: 'High-Impact Telemetry & QA Workflows',
    workflowsSubtitle:
      'Executive ROI command centers, automated 100%-call QA rubrics, and white-label client portals.',
    architectureTitle: 'Telemetry Ingestion & Analytics Architecture',
    architectureSubtitle:
      'End-of-call webhooks, automated LLM QA evaluation, Supabase aggregation, and Slack alerts.',
    deepDive: {
      title: 'Turn Every Voice Conversation Into Measurable Business Intelligence',
      paragraphs: [
        'You cannot optimize a voice agent’s conversion rate if insights are buried inside thousands of individual MP3 recordings. Ops leaders and agency clients need clear answers at a glance: How many appointments were booked today? Which ad campaign drove the highest connect rate? Where in the script are callers dropping off?',
        'We build bespoke Next.js & Supabase analytics portals connected to Vapi, Retell, Twilio, and your CRM—featuring searchable call players, automated LLM quality-assurance rubrics (0–100 call scoring), objection frequency charts, live cost/ROI tracking, and white-label client reporting views.',
      ],
    },
    scenarios: [
      {
        title: 'Executive ROI & Cost-per-Booked-Call Command Center',
        trigger: 'Leadership reviews daily/weekly voice automation performance.',
        action:
          'Aggregates telephony spend, LLM minutes, connect rates, and booked revenue attribution in one live view.',
        outcome: 'Crystal-clear proof of ROI down to exact cost per booked appointment.',
      },
      {
        title: 'Automated 100%-Call QA & Prompt Optimization',
        trigger: 'Every completed call is evaluated asynchronously by a QA rubric.',
        action:
          'Flags calls with high latency, interruptions, unanswered objections, or negative caller sentiment automatically.',
        outcome:
          'Engineers spot and fix prompt edge cases in hours instead of listening to random 2% call samples.',
      },
      {
        title: 'Client-Facing Agency Reporting Portals',
        trigger: 'AI automation agencies or multi-branch brands need transparent stakeholder reporting.',
        action:
          'Provides role-scoped dashboards with audio playback, searchable transcripts, and weekly digest exports.',
        outcome: 'Higher client retention and effortless executive stakeholder trust.',
      },
    ],
    sampleDialogue: {
      context: 'Example post-call AI QA telemetry insight surfaced automatically on the dashboard',
      agentName: 'Pulse Voice QA Engine (AI)',
      turns: [
        {
          speaker: 'Caller',
          text: 'Wait—do you integrate with ServiceTitan or only Google Calendar?',
        },
        {
          speaker: 'AI',
          text: 'We integrate natively with ServiceTitan—jobs, customer records, and technician zones sync in real time.',
        },
        {
          speaker: 'Caller',
          text: 'Oh nice, that was our main blocker with the last vendor. Let us book a demo.',
        },
        {
          speaker: 'AI',
          text: 'I have Tuesday at 10:00 AM Central open with our solutions lead. Shall I lock that in?',
        },
        {
          speaker: 'Caller',
          text: 'Yes, book Tuesday at 10 AM.',
        },
        {
          speaker: 'AI',
          text: '[Dashboard Telemetry Tagged → Outcome: Booked | Key Objection Overcome: ServiceTitan Integration | Sentiment: +0.92 | Call Cost: $0.19]',
        },
      ],
    },
    features: [
      'Live KPI cards: calls, connect %, booked meetings & cost/outcome',
      'Searchable audio player with synchronized speaker transcripts',
      'Automated 100%-coverage QA rubric & hallucination alerts',
      'Top caller objections & drop-off stage funnel analytics',
      'Campaign / UTM source attribution tied to CRM revenue',
      'Scheduled Slack & email weekly executive summary digests',
    ],
    flow: [
      {
        step: 'End-of-Call Webhook Ingestion',
        desc: 'Captures audio URL, stereo transcript, latency telemetry, tool calls, and token costs in Supabase.',
      },
      {
        step: 'Automated QA & Topic Tagging',
        desc: 'Scores script adherence, sentiment, objection category, and conversion disposition.',
      },
      {
        step: 'Live Dashboard Aggregation',
        desc: 'Updates real-time charts, funnel conversion stages, and searchable call tables.',
      },
      {
        step: 'Proactive Alerts & Weekly Digests',
        desc: 'Sends Slack notifications on flagged calls and delivers automated ROI reports to stakeholders.',
      },
    ],
    results: [
      { stat: '100%', label: 'Calls automatically QA-scored' },
      { stat: '+24%', label: 'Prompt conversion lift' },
      { stat: 'Real-time', label: 'Cost & ROI attribution' },
    ],
    integrations: [
      'Vapi Webhooks',
      'Retell Analytics',
      'Supabase / Postgres',
      'Next.js Portals',
      'Slack Alerts',
      'HubSpot / Stripe',
    ],
    faqs: [
      {
        question: 'Can one dashboard unify Retell AI, Vapi, ElevenLabs, and Twilio calls together?',
        answer:
          'Yes. End-of-call webhooks from every voice and telephony provider normalize into a single PostgreSQL/Supabase schema so you can compare connect rates, latency, and cost per outcome side by side.',
      },
      {
        question: 'How does automated 100%-call QA scoring catch prompt regressions?',
        answer:
          'After each call completes, an asynchronous QA pipeline checks mandatory disclosures, tool-call success, interruption latency, and objection handling—flagging low-scoring calls straight to Slack.',
      },
      {
        question: 'Can agencies give each client their own isolated login and brand view?',
        answer:
          'Yes. Using Supabase Row-Level Security (RLS) and role-scoped Next.js views, each client or branch manager sees only their own call recordings, KPIs, and weekly PDF/CSV digests.',
      },
      {
        question: 'How long does it take to build a custom voice telemetry portal?',
        answer:
          'Production Next.js & Supabase analytics portals typically launch in 2 to 4 weeks—including webhook ingestion, QA rubrics, role access, and CRM attribution joins.',
      },
    ],
  },
]

export const RICH_USE_CASES_BY_SLUG: Record<string, RichUseCaseSpec> = Object.fromEntries(
  RICH_USE_CASES.map((item) => [item.industry_slug, item])
)

/**
 * Merges a database UseCaseRecord (if present) with rich domain-specific content
 * so admin edits always override core fields while every use case retains bespoke
 * deep-dive copy, realistic dialogue, scenarios, compliance blocks, and unique FAQs.
 */
export function resolveRichUseCase(
  slug: string,
  dbRecord?: Partial<UseCaseRecord> | null,
  hiddenSlugs?: ReadonlySet<string> | null
): RichUseCaseSpec | null {
  if (!dbRecord && hiddenSlugs?.has(slug)) {
    return null
  }
  const preset = RICH_USE_CASES_BY_SLUG[slug]
  if (!dbRecord && !preset) {
    return null
  }

  if (preset && !dbRecord) {
    return preset
  }

  if (preset && dbRecord) {
    const ext = dbRecord.extended_content || undefined
    const isRealEstate = slug === 'real-estate'
    const isStaleLegacy = (val?: string | null) =>
      isPlaceholderGibberish(val) || (isRealEstate && isLegacyRealEstateCopy(val))

    const pickCleanText = (candidate: string | null | undefined, fallback: string): string => {
      const trimmed = (candidate || '').trim()
      if (!trimmed || isStaleLegacy(trimmed)) return fallback
      return trimmed
    }

    const rawName = (dbRecord.name || '').trim()
    const cleanName =
      !rawName ||
      isPlaceholderGibberish(rawName) ||
      rawName.toLowerCase() === preset.name.toLowerCase()
        ? preset.name
        : rawName

    const cleanFeatures = Array.isArray(dbRecord.features)
      ? dbRecord.features
          .map((f) => (typeof f === 'string' ? f.trim() : ''))
          .filter((f) => Boolean(f) && !isStaleLegacy(f))
      : []

    const hasLegacyRealEstateFeature =
      isRealEstate &&
      Array.isArray(dbRecord.features) &&
      dbRecord.features.some((f) => typeof f === 'string' && isLegacyRealEstateCopy(f))

    const cleanFlow = Array.isArray(dbRecord.flow)
      ? dbRecord.flow.filter(
          (item) =>
            item &&
            typeof item.step === 'string' &&
            typeof item.desc === 'string' &&
            item.step.trim().length > 0 &&
            item.desc.trim().length > 0 &&
            !isStaleLegacy(item.step) &&
            !isStaleLegacy(item.desc)
        )
      : []

    const hasLegacyRealEstateFlow =
      isRealEstate &&
      Array.isArray(dbRecord.flow) &&
      dbRecord.flow.some((item) => item?.step === 'Portal / IDX Webhook Fires')

    const cleanResults = Array.isArray(dbRecord.results)
      ? dbRecord.results.filter(
          (item) =>
            item &&
            typeof item.stat === 'string' &&
            typeof item.label === 'string' &&
            item.stat.trim().length > 0 &&
            item.label.trim().length > 0 &&
            !isStaleLegacy(item.stat) &&
            !isStaleLegacy(item.label)
        )
      : []

    const hasLegacyRealEstateResult =
      isRealEstate &&
      Array.isArray(dbRecord.results) &&
      dbRecord.results.some((item) => isLegacyRealEstateCopy(item?.label) || item?.stat === '300%' || item?.stat === '21x')

    const cleanScenarios =
      Array.isArray(ext?.scenarios) &&
      ext.scenarios.some(
        (s) =>
          s.title.trim() &&
          !isStaleLegacy(s.title) &&
          !isStaleLegacy(s.action) &&
          !isStaleLegacy(s.outcome)
      )
        ? ext.scenarios.filter(
            (s) =>
              s.title.trim() &&
              !isStaleLegacy(s.title) &&
              !isStaleLegacy(s.action) &&
              !isStaleLegacy(s.outcome)
          )
        : preset.scenarios

    const hasLegacyDialogue =
      isRealEstate &&
      ext?.sampleDialogue &&
      (isLegacyRealEstateCopy(ext.sampleDialogue.agentName) ||
        ext.sampleDialogue.turns?.some((t) => isLegacyRealEstateCopy(t.text)))

    return {
      ...preset,
      id: dbRecord.id || preset.id,
      created_at: dbRecord.created_at || preset.created_at,
      name: cleanName,
      categoryTag: pickCleanText(ext?.categoryTag, preset.categoryTag),
      accent: ext?.accent || preset.accent,
      headline: pickCleanText(dbRecord.headline, preset.headline),
      subhead: pickCleanText(dbRecord.subhead, preset.subhead),
      problem: pickCleanText(dbRecord.problem, preset.problem),
      cover_image_url: dbRecord.cover_image_url?.trim() || preset.cover_image_url,
      icon_name: dbRecord.icon_name?.trim() || preset.icon_name,
      deepDive:
        ext?.deepDive &&
        (ext.deepDive.title?.trim() ||
          (Array.isArray(ext.deepDive.paragraphs) && ext.deepDive.paragraphs.length > 0))
          ? {
              title: pickCleanText(ext.deepDive.title, preset.deepDive.title),
              paragraphs:
                Array.isArray(ext.deepDive.paragraphs) &&
                ext.deepDive.paragraphs.some((p) => p.trim() && !isStaleLegacy(p))
                  ? ext.deepDive.paragraphs.filter((p) => p.trim() && !isStaleLegacy(p))
                  : preset.deepDive.paragraphs,
            }
          : preset.deepDive,
      scenarios: cleanScenarios,
      sampleDialogue:
        !hasLegacyDialogue &&
        ext?.sampleDialogue &&
        (ext.sampleDialogue.agentName?.trim() ||
          ext.sampleDialogue.context?.trim() ||
          (Array.isArray(ext.sampleDialogue.turns) && ext.sampleDialogue.turns.length > 0))
          ? {
              agentName: pickCleanText(ext.sampleDialogue.agentName, preset.sampleDialogue.agentName),
              context: pickCleanText(ext.sampleDialogue.context, preset.sampleDialogue.context),
              turns:
                Array.isArray(ext.sampleDialogue.turns) &&
                ext.sampleDialogue.turns.some((t) => t.text.trim() && !isStaleLegacy(t.text))
                  ? ext.sampleDialogue.turns.filter((t) => t.text.trim() && !isStaleLegacy(t.text))
                  : preset.sampleDialogue.turns,
            }
          : preset.sampleDialogue,
      integrations:
        Array.isArray(ext?.integrations) && ext.integrations.length > 0
          ? ext.integrations
          : preset.integrations,
      features:
        !hasLegacyRealEstateFeature && cleanFeatures.length > 0 ? cleanFeatures : preset.features,
      flow: !hasLegacyRealEstateFlow && cleanFlow.length > 0 ? cleanFlow : preset.flow,
      results:
        !hasLegacyRealEstateResult && cleanResults.length > 0 ? cleanResults : preset.results,
      voice_agent_url: dbRecord.voice_agent_url?.trim() || preset.voice_agent_url || null,
      extended_content: ext || null,
    }
  }

  // Custom use case created in Admin that does not match one of the 12 presets
  const custom = dbRecord!
  const ext = custom.extended_content || undefined
  const customName = custom.name?.trim() || slug
  const customFeatures =
    Array.isArray(custom.features) && custom.features.length > 0
      ? custom.features
      : ['24/7 autonomous call handling', 'Instant qualification & routing', 'Real-time CRM logging']
  const customFlow =
    Array.isArray(custom.flow) && custom.flow.length > 0
      ? custom.flow
      : [
          {
            step: 'Inbound or Outbound Trigger',
            desc: `Caller connects or submits an inquiry for ${customName}.`,
          },
          {
            step: 'Conversational Qualification',
            desc: `AI captures structured ${customName} requirements naturally.`,
          },
          {
            step: 'Action & System Sync',
            desc: 'Books calendar slots, routes urgent calls, and logs data to CRM.',
          },
        ]

  return {
    id: custom.id,
    created_at: custom.created_at,
    industry_slug: custom.industry_slug || slug,
    name: customName,
    categoryTag: ext?.categoryTag?.trim() || `${customName} Automation Blueprint`,
    icon_name: custom.icon_name?.trim() || 'Briefcase',
    accent: ext?.accent || 'blue',
    cover_image_url:
      custom.cover_image_url?.trim() ||
      'https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1200&auto=format&fit=crop',
    metaTitle: `${customName} Automation & AI Systems | Abimbola.AI`,
    metaDescription: (
      custom.subhead ||
      `Production automation, CRM integration, and AI voice/chat workflows engineered for ${customName} teams.`
    ).slice(0, 155),
    headline: custom.headline || `${customName} Automation & AI Systems`,
    subhead:
      custom.subhead ||
      `Custom operational workflows and AI systems engineered specifically for ${customName}.`,
    bottleneckEyebrow: `Operational Friction in ${customName}`,
    bottleneckTitle: `The ${customName} Workflow Bottleneck`,
    problem:
      custom.problem ||
      `Manual call handling and disconnected tools slow down ${customName} response times and leak qualified pipeline.`,
    imageAlt: `${customName} automation architecture connecting inbound inquiries to AI qualification, CRM updates, and calendar scheduling`,
    imageCaptionTitle: `${customName} System Blueprint`,
    imageCaptionText: `Engineered around ${customName.toLowerCase()} terminology, schema-validated webhooks, and live CRM/calendar sync.`,
    workflowsTitle: `Core ${customName} Workflows`,
    workflowsSubtitle: `Automated inbound, outbound, and backend workflows tailored to ${customName.toLowerCase()} operations.`,
    architectureTitle: `${customName} System Architecture`,
    architectureSubtitle: `End-to-end execution flow from initial trigger to structured CRM logging.`,
    deepDive:
      ext?.deepDive &&
      (ext.deepDive.title?.trim() ||
        (Array.isArray(ext.deepDive.paragraphs) && ext.deepDive.paragraphs.length > 0))
        ? {
            title: ext.deepDive.title?.trim() || `How Automation & AI Operate in ${customName}`,
            paragraphs:
              Array.isArray(ext.deepDive.paragraphs) && ext.deepDive.paragraphs.length > 0
                ? ext.deepDive.paragraphs
                : [
                    custom.subhead ||
                      `Every ${customName} operation carries domain-specific qualification rules, API workflows, and handoff logic that generic tools miss.`,
                  ],
          }
        : {
            title: `How Automation & AI Operate in ${customName}`,
            paragraphs: [
              custom.subhead ||
                `Every ${customName} operation carries domain-specific qualification rules, API workflows, and handoff logic that generic tools miss.`,
              `By combining schema-validated webhook middleware with real-time tool calling, this ${customName} deployment executes ${customFeatures
                .slice(0, 3)
                .join(', ')
                .toLowerCase()} reliably around the clock.`,
            ],
          },
    scenarios:
      Array.isArray(ext?.scenarios) && ext.scenarios.length > 0
        ? ext.scenarios
        : customFlow.slice(0, 3).map((item, idx) => ({
            title: item.step,
            trigger: `Stage ${idx + 1} of the ${customName} workflow`,
            action: item.desc,
            outcome: customFeatures[idx] || 'Automated resolution & instant CRM sync.',
          })),
    sampleDialogue:
      ext?.sampleDialogue &&
      (ext.sampleDialogue.agentName?.trim() ||
        ext.sampleDialogue.context?.trim() ||
        (Array.isArray(ext.sampleDialogue.turns) && ext.sampleDialogue.turns.length > 0))
        ? {
            context: ext.sampleDialogue.context?.trim() || `Live ${customName} automation flow`,
            agentName: ext.sampleDialogue.agentName?.trim() || `${customName} Assistant (AI)`,
            turns:
              Array.isArray(ext.sampleDialogue.turns) && ext.sampleDialogue.turns.length > 0
                ? ext.sampleDialogue.turns
                : [
                    {
                      speaker: 'AI',
                      text: `Hello! Thanks for reaching out to our ${customName} desk—how can I help you today?`,
                    },
                  ],
          }
        : {
            context: `Live ${customName} automation flow`,
            agentName: `${customName} Assistant (AI)`,
            turns: [
              {
                speaker: 'AI',
                text: `Hello! Thanks for reaching out to our ${customName} automated desk—how can I help you today?`,
              },
              {
                speaker: 'Caller',
                text: `Hi, I wanted to get started and check availability this week.`,
              },
              {
                speaker: 'AI',
                text: `I can take care of that right now. Let me ask two quick questions so we route everything accurately.`,
              },
              {
                speaker: 'Caller',
                text: `Sounds great, go ahead.`,
              },
            ],
          },
    features: customFeatures,
    flow: customFlow,
    results:
      Array.isArray(custom.results) && custom.results.length > 0
        ? custom.results
        : [{ stat: '24/7', label: 'Autonomous coverage' }],
    integrations:
      Array.isArray(ext?.integrations) && ext.integrations.length > 0
        ? ext.integrations
        : ['CRM Webhooks', 'Google Calendar', 'Cal.com', 'Twilio SIP', 'n8n'],
    faqs: [
      {
        question: `How does this ${customName} system connect with our existing CRM and calendar?`,
        answer: `We wire schema-validated webhooks and n8n middleware directly into your existing CRM and scheduling stack so leads, call notes, and bookings sync automatically without manual data entry.`,
      },
      {
        question: `What is the realistic rollout timeline for ${customName}?`,
        answer: `Most custom ${customName.toLowerCase()} automation deployments go from initial operational audit to production in 2 to 4 weeks, including edge-case testing and team handoff.`,
      },
    ],
    voice_agent_url: custom.voice_agent_url?.trim() || null,
    extended_content: ext || null,
  }
}

/**
 * Merges published DB use cases with the 12 rich defaults (preserving DB order & edits first,
 * then appending any remaining built-in slugs that haven't been added to the DB yet).
 * Built-in slugs explicitly drafted or archived in the database (passed via `hiddenSlugs`)
 * are respected and NOT re-injected.
 */
export function mergePublishedUseCases(
  dbRecords?: Partial<UseCaseRecord>[] | null,
  hiddenSlugs?: ReadonlySet<string> | null
): RichUseCaseSpec[] {
  if (!dbRecords || dbRecords.length === 0) {
    if (!hiddenSlugs || hiddenSlugs.size === 0) return RICH_USE_CASES
    return RICH_USE_CASES.filter((preset) => !hiddenSlugs.has(preset.industry_slug))
  }

  const seen = new Set<string>()
  const merged: RichUseCaseSpec[] = []

  for (const row of dbRecords) {
    const slug = row.industry_slug?.trim()
    if (!slug || seen.has(slug)) continue
    seen.add(slug)
    const resolved = resolveRichUseCase(slug, row)
    if (resolved) merged.push(resolved)
  }

  for (const preset of RICH_USE_CASES) {
    if (!seen.has(preset.industry_slug) && !hiddenSlugs?.has(preset.industry_slug)) {
      seen.add(preset.industry_slug)
      merged.push(preset)
    }
  }

  return merged
}
