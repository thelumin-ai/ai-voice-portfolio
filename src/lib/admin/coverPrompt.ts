/**
 * Synthesizes photorealistic, magazine-grade (high-CTR) editorial cover image prompts
 * from blog post or portfolio project fields across 56 curated real-world photography
 * styles — strictly avoiding abstract 3D/neon AI clichés.
 */

export type CoverStyleCategory =
  | 'Magazine & Editorial'
  | 'Founder & People'
  | 'Workspace & Hardware'
  | 'Industry On-Location'
  | 'Lighting & Mood'
  | 'Camera & Film'
  | 'High-CTR Framing'

export const COVER_STYLE_CATEGORIES: readonly CoverStyleCategory[] = [
  'Magazine & Editorial',
  'Founder & People',
  'Workspace & Hardware',
  'Industry On-Location',
  'Lighting & Mood',
  'Camera & Film',
  'High-CTR Framing',
] as const

export interface CoverStyleDefinition {
  id: string
  label: string
  category: CoverStyleCategory
  hint: string
  keywords: readonly string[]
  /** 'auto' blends article industry scene; 'fixed' uses this style's own concrete setting */
  sceneMode: 'auto-editorial' | 'auto-founder' | 'auto-workspace' | 'fixed'
  sceneOverlay: string
  cameraAndLighting: string
}

export const COVER_IMAGE_STYLE_OPTIONS = [
  // ── 1. Magazine & Editorial (8) ───────────────────────────────────────────
  {
    id: 'editorial-photo',
    label: 'Editorial Magazine',
    category: 'Magazine & Editorial',
    hint: 'Bloomberg Businessweek / Fast Company candid real-world business photo',
    keywords: ['bloomberg', 'fast company', 'magazine', 'ctr', 'business', 'candid'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Authentic candid business magazine photography capturing a real human moment directly connected to the article topic.',
    cameraAndLighting:
      'Bloomberg Businessweek / Fast Company editorial aesthetic, shot on full-frame 35mm camera with 50mm f/1.8 lens, crisp natural daylight, rich true-to-life skin tones, high focal contrast that pops at blog thumbnail size.',
  },
  {
    id: 'wired-tech-journalism',
    label: 'Wired Tech Feature',
    category: 'Magazine & Editorial',
    hint: 'Bold high-contrast modern tech journalism portrait in a real studio',
    keywords: ['wired', 'verge', 'tech', 'bold', 'journalism', 'modern'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Modern tech-magazine feature photograph showing a confident real-world operator or engineer in an architectural workspace with crisp geometric shadows.',
    cameraAndLighting:
      'Wired / The Verge feature photography aesthetic, 35mm lens at f/2.0, punchy directional daylight with subtle cool-warm color contrast, razor-sharp subject focus.',
  },
  {
    id: 'forbes-executive',
    label: 'Forbes Executive',
    category: 'Magazine & Editorial',
    hint: 'Authoritative founder profile in sunlit glass headquarters',
    keywords: ['forbes', 'ceo', 'founder', 'executive', 'luxury', 'authority'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Polished executive profile photograph of a decisive business leader in a sunlit high-rise glass headquarters overlooking the city.',
    cameraAndLighting:
      'Forbes cover-story photography, medium-format clarity, 85mm f/2.0 lens, soft architectural window key light with subtle crisp edge highlight.',
  },
  {
    id: 'nytimes-documentary',
    label: 'NYT Documentary',
    category: 'Magazine & Editorial',
    hint: 'Unposed observational photojournalism with honest natural light',
    keywords: ['nytimes', 'photojournalism', 'authentic', 'unposed', 'real', 'honest'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Unposed observational photojournalism capturing a real person absorbed in genuine work — zero posed smiles, totally natural posture and lived-in environment.',
    cameraAndLighting:
      'New York Times Magazine documentary photography, 35mm f/2.0 natural ambient room light, authentic subtle grain, honest unretouched textures.',
  },
  {
    id: 'hbr-boardroom',
    label: 'HBR Strategy Room',
    category: 'Magazine & Editorial',
    hint: 'Sharp leadership discussion across a sunlit glass & oak conference room',
    keywords: ['hbr', 'harvard', 'strategy', 'boardroom', 'meeting', 'b2b', 'enterprise'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Two sharp executives and a strategist leaning in across a sunlit oak-and-glass conference table with sleek laptops, leather notebooks, and espresso cups during a decisive strategy discussion.',
    cameraAndLighting:
      'Harvard Business Review editorial photography, 50mm f/2.2 lens, balanced architectural daylight, crisp depth of field separating foreground speakers from glass office background.',
  },
  {
    id: 'monocle-lifestyle',
    label: 'Monocle Design Press',
    category: 'Magazine & Editorial',
    hint: 'Refined European architectural daylight, warm timber & minimalist craft',
    keywords: ['monocle', 'european', 'minimal', 'warm', 'design', 'architecture'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Refined editorial scene set inside a warm minimalist timber-and-concrete design studio with mid-century furniture, indoor olive tree, and calm daylight.',
    cameraAndLighting:
      'Monocle magazine photography aesthetic, natural overcast window light, subtle warm filmic color palette, clean balanced architectural lines.',
  },
  {
    id: 'wsj-financial',
    label: 'Wall Street Journal',
    category: 'Magazine & Editorial',
    hint: 'Crisp financial-district editorial with glass towers & decisive energy',
    keywords: ['wsj', 'finance', 'enterprise', 'corporate', 'city', 'skyline'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A composed executive walking through a sunlit financial district glass atrium while taking an urgent live call on a smartphone, brief portfolio under arm, crisp urban architecture rising behind.',
    cameraAndLighting:
      'Wall Street Journal photojournalism aesthetic, 50mm f/2.0, clean natural daylight reflecting off architectural glass, crisp realistic contrast.',
  },
  {
    id: 'time-cover-portrait',
    label: 'Hero Cover Portrait',
    category: 'Magazine & Editorial',
    hint: 'Commanding waist-up magazine cover portrait with dramatic rim light',
    keywords: ['time', 'cover', 'portrait', 'leader', 'dramatic', 'hero'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Commanding waist-up editorial portrait of a poised technology founder looking thoughtfully just past the camera inside a real modern studio with subtle architectural depth behind.',
    cameraAndLighting:
      'Time Magazine editorial portrait lighting, 85mm f/1.8 lens, sculpted directional key light with crisp warm rim separation against deep natural architectural shadows.',
  },

  // ── 2. Founder & People (8) ───────────────────────────────────────────────
  {
    id: 'founder-studio',
    label: 'Founder / Studio',
    category: 'Founder & People',
    hint: 'Authentic portrait of a builder or founder in a sunlit modern office',
    keywords: ['founder', 'studio', 'portrait', 'builder', 'startup', 'office'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Authentic documentary portrait of a modern startup founder in smart-casual attire at a sunlit studio office with laptop and desk gear naturally visible.',
    cameraAndLighting:
      'Shot on full-frame 35mm camera with 50mm f/1.8 lens, soft natural side-window daylight, authentic skin texture, warm approachable editorial color grade.',
  },
  {
    id: 'candid-phone-call',
    label: 'Candid Live Call',
    category: 'Founder & People',
    hint: 'Authentic mid-conversation moment on a flagship smartphone (great for Voice AI)',
    keywords: ['phone', 'call', 'voice', 'conversation', 'smartphone', 'sales'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Candid close-up editorial photograph of an engaged business owner smiling naturally mid-conversation on a smartphone call beside bright sunlit office windows, natural hand gesture.',
    cameraAndLighting:
      '50mm f/1.4 shallow depth of field, golden natural window light illuminating the face and smartphone, crisp background bokeh for high thumbnail click-through.',
  },
  {
    id: 'team-whiteboard',
    label: 'War Room Builders',
    category: 'Founder & People',
    hint: 'Two founders mapping systems together in a bright glass studio',
    keywords: ['team', 'collaboration', 'whiteboard', 'startup', 'engineers', 'workshop'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Two focused startup builders in smart-casual attire collaborating beside a clean sunlit glass wall with simple hand-drawn workflow boxes (unreadable/softly out of focus), laptops and coffee on the oak table.',
    cameraAndLighting:
      'Documentary startup photography, 35mm f/2.0 lens, bright natural skylight, energetic authentic expressions and crisp real-world textures.',
  },
  {
    id: 'coffee-shop-founder',
    label: 'Artisan Café Work',
    category: 'Founder & People',
    hint: 'Entrepreneur taking a call with laptop & latte in a sunlit brick café',
    keywords: ['coffee', 'cafe', 'casual', 'entrepreneur', 'laptop', 'warm'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A relaxed, confident founder seated at a sunlit wooden table in a warm brick-and-plant artisan coffee shop, smiling during a live phone call with an open aluminum laptop and ceramic latte cup beside them.',
    cameraAndLighting:
      'Lifestyle editorial photography, 50mm f/1.8, warm morning sun streaming across wooden table, creamy background café bokeh, organic skin tones.',
  },
  {
    id: 'keynote-speaker',
    label: 'Keynote Stage',
    category: 'Founder & People',
    hint: 'Confident speaker in crisp spotlight on a real tech conference stage',
    keywords: ['keynote', 'stage', 'conference', 'talk', 'authority', 'spotlight'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A charismatic tech founder speaking passionately on a real modern conference stage wearing a sleek lapel mic, warm stage spotlight illuminating them with a softly blurred dark audience and clean stage backdrop behind.',
    cameraAndLighting:
      'Live event documentary photography, 70-200mm f/2.8 telephoto compression, crisp theatrical key spotlight with subtle atmospheric stage haze.',
  },
  {
    id: 'podcast-interview',
    label: 'Podcast Studio Live',
    category: 'Founder & People',
    hint: 'Two voices talking across broadcast Shure-style microphones in warm studio',
    keywords: ['podcast', 'mic', 'voice', 'audio', 'interview', 'studio'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Two engaging business leaders seated across a warm walnut table in a sunlit wood-slat acoustic studio, speaking animatedly into matte-black broadcast microphones on boom arms with coffee mugs nearby.',
    cameraAndLighting:
      'Editorial studio documentary, 50mm f/1.8, warm practical studio lighting balanced with soft daylight, crisp microphone metal detail and natural human expressions.',
  },
  {
    id: 'client-handshake',
    label: 'Deal Closed Moment',
    category: 'Founder & People',
    hint: 'Authentic warm client greeting or partnership moment in bright modern lobby',
    keywords: ['deal', 'client', 'partnership', 'handshake', 'trust', 'closing'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Two smiling business professionals sharing a genuine handshake inside a bright modern glass-and-oak office lobby bathed in warm afternoon sunlight, authentic joy and trust.',
    cameraAndLighting:
      '50mm f/2.0 candid commercial photography, crisp natural backlighting from architectural windows, warm high-trust editorial tones.',
  },
  {
    id: 'remote-nomad',
    label: 'Global Executive',
    category: 'Founder & People',
    hint: 'Focused leader working by a sunlit architectural terrace or boutique lounge',
    keywords: ['remote', 'travel', 'lounge', 'freedom', 'scaling', 'executive'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A composed founder in crisp linen smart-casual attire taking a voice call on wireless earbuds at a sunlit architectural lounge overlooking greenery, sleek laptop open on a travertine table.',
    cameraAndLighting:
      'Modern lifestyle editorial photography, 35mm f/2.0, bright Mediterranean-style natural sunlight, airy clean colors and sharp focal subject.',
  },

  // ── 3. Workspace & Hardware (8) ───────────────────────────────────────────
  {
    id: 'real-workspace',
    label: 'Real Workspace',
    category: 'Workspace & Hardware',
    hint: 'Natural-light close-up of phone, wireless headset, laptop & notebook',
    keywords: ['workspace', 'desk', 'hardware', 'phone', 'laptop', 'no people'],
    sceneMode: 'auto-workspace',
    sceneOverlay:
      'Clean, tactile real-world desk photograph featuring real everyday business hardware (smartphone, wireless headset, aluminum laptop, notebook, coffee) matched to the article topic.',
    cameraAndLighting:
      'Natural window-light commercial still-life photography, 50mm f/2.0, crisp physical materials (oak wood, brushed aluminum, matte glass, ceramic), soft organic shadows.',
  },
  {
    id: 'studio-mic-closeup',
    label: 'Voice Studio Mic',
    category: 'Workspace & Hardware',
    hint: 'Shallow-DOF hero shot of a broadcast condenser microphone & headphones',
    keywords: ['microphone', 'voice', 'audio', 'shure', 'studio', 'elevenlabs'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Crisp three-quarter close-up of a matte-black broadcast studio microphone mounted on a metal boom arm beside minimalist over-ear headphones, a sleek smartphone, and an open laptop on a warm walnut desk.',
    cameraAndLighting:
      'Product-editorial studio photography, 85mm f/1.8 lens, warm golden window light catching metallic microphone mesh against softly blurred acoustic wood paneling.',
  },
  {
    id: 'overhead-flatlay',
    label: 'Overhead Flatlay',
    category: 'Workspace & Hardware',
    hint: 'Top-down crisp sunlight layout of phone, notebook, headset & espresso',
    keywords: ['flatlay', 'top-down', 'overhead', 'minimal', 'desk', 'clean'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Clean 90-degree overhead flatlay photograph on a sunlit natural oak tabletop: sleek flagship smartphone, wireless earbuds case, open unlined linen notebook, matte black pen, aluminum laptop edge, and ceramic espresso cup.',
    cameraAndLighting:
      'Crisp morning window sunlight casting soft diagonal botanical shadows across the desk, 50mm distortion-free studio overhead framing, high editorial polish.',
  },
  {
    id: 'dual-monitor-dev',
    label: 'Engineer Workstation',
    category: 'Workspace & Hardware',
    hint: 'Real dual-monitor engineering & voice-testing desk by industrial windows',
    keywords: ['developer', 'engineer', 'monitors', 'coding', 'setup', 'keyboard'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Authentic three-quarter shot of a clean software engineer desk beside tall industrial loft windows: sleek dual monitors (screens softly blurred, no readable text), mechanical keyboard, studio microphone, smartphone on dock, and ceramic mug.',
    cameraAndLighting:
      'Documentary tech photography, 35mm f/2.2, warm afternoon daylight balanced with a soft amber desk lamp, crisp tangible textures.',
  },
  {
    id: 'hands-on-smartphone',
    label: 'Hands on Smartphone',
    category: 'Workspace & Hardware',
    hint: 'Close-up of real hands holding a smartphone on an active call in sunlit office',
    keywords: ['hands', 'mobile', 'smartphone', 'call', 'closeup', 'action'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Tight authentic editorial shot of a professional holding a sleek modern smartphone near an oak table during a live voice call (screen softly angled/blurred so zero text is readable), tailored cuff, warm sunlit office blurred behind.',
    cameraAndLighting:
      '50mm f/1.8 shallow depth of field, natural side daylight emphasizing authentic hand and metal textures, crisp thumbnail readability.',
  },
  {
    id: 'minimalist-apple-desk',
    label: 'Minimalist Daylight Desk',
    category: 'Workspace & Hardware',
    hint: 'Ultra-clean Scandinavian daylight desk with brushed aluminum & pale oak',
    keywords: ['minimalist', 'apple', 'scandinavian', 'white', 'bright', 'clean'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Ultra-clean Scandinavian modern workspace in bright morning sunlight: pale white-oak desk, sleek silver laptop, matte smartphone stand, wireless headset, small ceramic vase with eucalyptus stem, sunlit white plaster wall.',
    cameraAndLighting:
      'High-key architectural product photography, 50mm f/2.8, soft diffused northern daylight, airy premium minimalist look.',
  },
  {
    id: 'command-center',
    label: 'Agency Ops Desk',
    category: 'Workspace & Hardware',
    hint: 'Real sunlit operations studio with sleek displays, headset & notebooks',
    keywords: ['operations', 'agency', 'crm', 'dashboard', 'office', 'scale'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Wide three-quarter editorial view of a refined modern operations office desk in bright daylight: crisp widescreen monitor (softly defocused colorful charts, no readable text), wireless headset on aluminum stand, smartphone, and neat leather planner.',
    cameraAndLighting:
      '35mm f/2.4 commercial interior photography, crisp natural daylight from floor-to-ceiling windows, vibrant trustworthy colors.',
  },
  {
    id: 'server-hardware',
    label: 'Real Fiber & Hardware',
    category: 'Workspace & Hardware',
    hint: 'Macro real-world fiber-optic cables & enterprise telephony hardware',
    keywords: ['infrastructure', 'sip', 'telephony', 'servers', 'latency', 'hardware'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Photorealistic shallow-depth close-up of real physical enterprise telephony and fiber-optic patch cables neatly routed into brushed-metal server hardware inside a clean modern data room with subtle warm and cool status indicator points.',
    cameraAndLighting:
      '85mm f/2.0 industrial documentary photography, real metallic reflections and tactile braided cables, zero sci-fi CGI or holograms.',
  },

  // ── 4. Industry On-Location (8) ───────────────────────────────────────────
  {
    id: 'luxury-real-estate',
    label: 'Modern Real Estate',
    category: 'Industry On-Location',
    hint: 'Sunlit architectural home interior with advisor on a live property call',
    keywords: ['real estate', 'realtor', 'house', 'property', 'architecture', 'listings'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A sharp real estate advisor standing inside a sunlit modern glass-and-oak architectural residence, smiling warmly during a live client call on a smartphone while holding a tablet, lush yard visible through sliding glass doors.',
    cameraAndLighting:
      'Architectural Digest meets Forbes editorial photography, 35mm f/2.0, golden natural daylight pouring across wide-plank oak floors.',
  },
  {
    id: 'solar-rooftop',
    label: 'Solar & Clean Energy',
    category: 'Industry On-Location',
    hint: 'Solar advisor outdoors beside a bright home with rooftop solar panels',
    keywords: ['solar', 'energy', 'rooftop', 'homeowner', 'outdoor', 'sunlight'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A friendly solar energy consultant in smart crisp outdoor attire standing outside a modern sunlit residential home with dark rooftop solar panels clearly visible behind them, engaged in a warm phone consultation with a tablet in hand.',
    cameraAndLighting:
      'Crisp golden-afternoon outdoor editorial photography, 50mm f/2.0, clear blue sky, natural sunlit warmth and sharp subject separation.',
  },
  {
    id: 'modern-clinic',
    label: 'Medical & Dental Clinic',
    category: 'Industry On-Location',
    hint: 'Bright contemporary clinic reception with warm coordinator on a call',
    keywords: ['healthcare', 'dental', 'medical', 'clinic', 'patient', 'reception'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A warm, composed patient coordinator at a bright contemporary medical and dental clinic reception desk with soft daylight and indoor greenery, smiling genuinely during a calm live phone call beside a sleek modern office handset.',
    cameraAndLighting:
      'Clean bright healthcare editorial photography, 50mm f/2.0, reassuring sunlit architectural tones, crisp skin textures and natural warmth.',
  },
  {
    id: 'ecommerce-studio',
    label: 'E-Commerce Fulfillment',
    category: 'Industry On-Location',
    hint: 'Brand founder in bright studio with neatly stacked shipping parcels',
    keywords: ['ecommerce', 'shopify', 'retail', 'shipping', 'orders', 'founder'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A modern direct-to-consumer brand founder standing inside a sunlit boutique fulfillment studio, smiling while taking a customer call on a smartphone beside neatly stacked kraft shipping parcels and clean wooden shelving.',
    cameraAndLighting:
      'Fast Company retail feature photography, 35mm f/2.0, crisp warehouse window light, tactile cardboard and wood textures.',
  },
  {
    id: 'home-services-field',
    label: 'Home Services & Trades',
    category: 'Industry On-Location',
    hint: 'Operations lead outdoors beside clean service vehicle & suburban home',
    keywords: ['hvac', 'plumbing', 'roofing', 'home services', 'dispatch', 'contractor'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A confident home-services operations manager in a clean collared work polo standing outdoors in warm morning sunlight near a tidy residential driveway and clean unmarked white service van, smiling on a live dispatch call on a smartphone.',
    cameraAndLighting:
      'Authentic commercial documentary photography, 50mm f/2.0, crisp morning outdoor daylight, relatable high-trust visual story.',
  },
  {
    id: 'legal-consulting',
    label: 'Law & Advisory Suite',
    category: 'Industry On-Location',
    hint: 'Tailored oak-and-glass consulting office with decisive executive energy',
    keywords: ['legal', 'law', 'consulting', 'advisory', 'insurance', 'partner'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A poised senior partner in refined business attire seated in a warm oak-and-glass consulting office with tall sunlit bookshelves softly blurred behind, speaking intently during a client advisory call on a smartphone.',
    cameraAndLighting:
      'Executive editorial photography, 85mm f/2.0, warm architectural daylight, rich timber and glass depth.',
  },
  {
    id: 'hospitality-concierge',
    label: 'Hospitality Concierge',
    category: 'Industry On-Location',
    hint: 'Upscale boutique hotel or restaurant front desk in warm ambient light',
    keywords: ['hotel', 'hospitality', 'restaurant', 'concierge', 'booking', 'luxury'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A welcoming boutique hotel concierge standing behind a sleek marble-and-oak reception desk bathed in warm sunlight, smiling naturally while assisting a guest over a modern desk handset with lush lobby architecture behind.',
    cameraAndLighting:
      'Luxury hospitality magazine photography, 50mm f/1.8, warm ambient glow balanced with crisp sunlit doorway light.',
  },
  {
    id: 'automotive-showroom',
    label: 'Modern Auto Showroom',
    category: 'Industry On-Location',
    hint: 'Contemporary glass automotive showroom lounge with advisor on call',
    keywords: ['automotive', 'dealership', 'cars', 'showroom', 'service', 'sales'],
    sceneMode: 'fixed',
    sceneOverlay:
      'A sharp automotive client advisor standing inside a bright contemporary glass-walled showroom with sleek modern vehicles softly blurred behind them, smiling warmly while confirming a test-drive appointment on a smartphone.',
    cameraAndLighting:
      'Commercial editorial photography, 50mm f/2.0, crisp natural showroom reflections, clean architectural lines.',
  },

  // ── 5. Lighting & Mood (8) ────────────────────────────────────────────────
  {
    id: 'golden-hour-sun',
    label: 'Golden Hour Warmth',
    category: 'Lighting & Mood',
    hint: 'Rich late-afternoon amber sunbeams streaming across a real studio',
    keywords: ['golden hour', 'sunset', 'warm', 'sunlight', 'cinematic', 'glow'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Real-world editorial scene bathed in long, rich golden-hour late-afternoon sunbeams streaming across warm hardwood and glass.',
    cameraAndLighting:
      '50mm f/1.6 full-frame camera, dramatic warm amber rim light, rich golden highlights and soft natural shadows, high-CTR warmth.',
  },
  {
    id: 'bright-airy-daylight',
    label: 'Bright Airy Daylight',
    category: 'Lighting & Mood',
    hint: 'Clean high-key natural morning sunlight — crisp, uplifting & high trust',
    keywords: ['bright', 'airy', 'morning', 'clean', 'fresh', 'light'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Bright, uplifting real-world scene inside a sun-drenched modern space with airy white architecture, pale wood, and fresh indoor greenery.',
    cameraAndLighting:
      'High-key natural morning daylight photography, 50mm f/2.2, crisp whites, clean pastel shadows, ultra-trustworthy modern editorial feel.',
  },
  {
    id: 'dramatic-chiaroscuro',
    label: 'Dramatic Window Light',
    category: 'Lighting & Mood',
    hint: 'High-contrast directional window beam with deep crisp editorial shadows',
    keywords: ['dramatic', 'contrast', 'chiaroscuro', 'moody', 'bold', 'shadow'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Sculpted high-contrast editorial photograph lit by a single crisp shaft of natural light from a tall architectural window, creating bold visual drama.',
    cameraAndLighting:
      '35mm camera, 50mm f/1.8 lens, dramatic chiaroscuro window lighting, deep crisp dark background shadows, scroll-stopping thumbnail contrast.',
  },
  {
    id: 'blue-hour-city',
    label: 'Blue Hour Skyline',
    category: 'Lighting & Mood',
    hint: 'Deep twilight skyline outside warm tungsten-lit modern office glass',
    keywords: ['twilight', 'blue hour', 'city', 'skyline', 'evening', 'executive'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Authentic dusk office scene beside floor-to-ceiling windows overlooking a real twilight city skyline, warm interior tungsten lamp contrasting against deep blue twilight sky outside.',
    cameraAndLighting:
      '35mm f/1.8 low-light editorial photography, rich warm-vs-cool tungsten and twilight color separation, authentic cinematic depth.',
  },
  {
    id: 'rainy-window-cozy',
    label: 'Rainy Day Focus',
    category: 'Lighting & Mood',
    hint: 'Authentic rain droplets on studio glass with warm desk lamp & deep focus',
    keywords: ['rain', 'cozy', 'focus', 'lamp', 'quiet', 'deep work'],
    sceneMode: 'auto-workspace',
    sceneOverlay:
      'Intimate authentic studio scene beside a large window speckled with real natural raindrops, warm brass desk lamp illuminating a focused workspace and steaming mug.',
    cameraAndLighting:
      '50mm f/1.4 shallow depth of field, cozy amber practical light against cool overcast rainy blue glass, tactile atmospheric realism.',
  },
  {
    id: 'high-contrast-studio',
    label: 'Editorial Pop Flash',
    category: 'Lighting & Mood',
    hint: 'Punchy magazine editorial flash for ultra-crisp scroll-stopping feeds',
    keywords: ['punchy', 'pop', 'vibrant', 'flash', 'bold', 'social'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Crisp, high-energy modern magazine feature photo with bold subject presence and sharp physical detail engineered to pop immediately on LinkedIn and X cards.',
    cameraAndLighting:
      'Commercial magazine lighting with crisp key fill and subtle specular catchlights in eyes, 50mm f/2.8, sharp micro-contrast and vibrant true colors.',
  },
  {
    id: 'morning-espresso',
    label: '7AM Morning Momentum',
    category: 'Lighting & Mood',
    hint: 'Crisp early sunrise shafts across a fresh desk and steaming espresso',
    keywords: ['morning', 'sunrise', 'coffee', 'energy', 'productivity', 'fresh'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Energizing early-morning real-world scene with crisp low sunrise light hitting a tidy wooden table, steaming ceramic espresso cup, smartphone, and an alert focused founder.',
    cameraAndLighting:
      '35mm f/2.0 crisp sunrise light beams, clean warm shadows, fresh inviting morning palette.',
  },
  {
    id: 'night-office-glow',
    label: 'Late Night Builder',
    category: 'Lighting & Mood',
    hint: 'Authentic after-hours studio lit by warm desk lamp & blurred city lights',
    keywords: ['night', 'late', 'builder', 'hustle', 'startup', 'after hours'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Authentic late-evening documentary shot of a founder or engineer focused at a warm wooden desk lit by a sculptural warm desk lamp, soft bokeh city lights twinkling through dark office windows behind.',
    cameraAndLighting:
      '50mm f/1.4 low-light documentary photography, authentic warm tungsten glow, crisp realistic shadows, zero neon cyberpunk colors.',
  },

  // ── 6. Camera & Film Aesthetics (8) ───────────────────────────────────────
  {
    id: 'kodak-portra-400',
    label: 'Kodak Portra 400 Film',
    category: 'Camera & Film',
    hint: 'Organic 35mm analog film grain, natural skin tones & warm highlights',
    keywords: ['kodak', 'portra', 'film', 'analog', '35mm', 'organic'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Candid real-world photograph with timeless analog warmth, natural unhurried posture, and honest physical surroundings.',
    cameraAndLighting:
      'Shot on real Kodak Portra 400 35mm color negative film, subtle organic film grain, gentle highlight roll-off, natural creamy skin tones, zero synthetic digital sheen.',
  },
  {
    id: 'leica-street-35mm',
    label: 'Leica 35mm Street',
    category: 'Camera & Film',
    hint: 'Candid urban documentary with crisp Leica micro-contrast & natural grit',
    keywords: ['leica', 'street', 'urban', 'candid', 'documentary', '35mm'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Spontaneous urban documentary frame of a real professional stepping out of a modern city building mid-phone-call amidst natural street architecture and crisp daylight.',
    cameraAndLighting:
      'Shot on Leica M-series with 35mm Summilux f/1.4 lens, unmistakable optical micro-contrast, natural candid framing, authentic city atmosphere.',
  },
  {
    id: 'medium-format-hasselblad',
    label: 'Hasselblad Medium Format',
    category: 'Camera & Film',
    hint: 'Ultra-detailed commercial photography with velvety depth & clarity',
    keywords: ['hasselblad', 'medium format', 'sharp', 'premium', 'commercial', 'clarity'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Ultra-refined commercial magazine photograph with extraordinary real-world textile, architectural, and natural human detail.',
    cameraAndLighting:
      'Shot on Hasselblad X2D medium-format digital camera with 80mm f/1.9 lens, razor-sharp focal plane, effortless three-dimensional background falloff, neutral true-to-life color science.',
  },
  {
    id: 'anamorphic-cinema',
    label: 'Anamorphic Cinema Still',
    category: 'Camera & Film',
    hint: 'Widescreen theatrical film frame with subtle warm optical depth',
    keywords: ['cinema', 'movie', 'film still', 'anamorphic', 'widescreen', 'cinematic'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Evocative widescreen cinema-grade frame capturing a decisive real-world business moment as if lifted from an acclaimed business documentary film.',
    cameraAndLighting:
      'Shot on ARRI Alexa with 40mm anamorphic cinema lens, organic oval background bokeh, refined theatrical color grade, natural practical lighting.',
  },
  {
    id: 'sony-85mm-bokeh',
    label: '85mm Portrait Bokeh',
    category: 'Camera & Film',
    hint: 'Flattering portrait compression with creamy background separation',
    keywords: ['85mm', 'portrait', 'bokeh', 'shallow', 'crisp', 'human'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Intimate, flattering three-quarter editorial portrait of a real professional engaged in their craft, cleanly isolated from a softly melted sunlit architectural background.',
    cameraAndLighting:
      'Shot on full-frame 85mm f/1.4 prime lens, crisp eye focus, ultra-creamy background bokeh, warm natural window catchlights.',
  },
  {
    id: 'bw-leica-monochrome',
    label: 'Editorial Black & White',
    category: 'Camera & Film',
    hint: 'Timeless high-contrast monochrome journalism for bold opinion pieces',
    keywords: ['black and white', 'monochrome', 'bw', 'opinion', 'essay', 'classic'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Iconic timeless monochrome editorial photograph of a thoughtful leader or builder in a crisp architectural setting, conveying authority and editorial weight.',
    cameraAndLighting:
      'Shot on Leica M11 Monochrom 50mm f/2.0, rich silver-gelatin black-and-white tonal range, deep velvety blacks, luminous highlights, zero color.',
  },
  {
    id: 'fuji-velvia-vibrant',
    label: 'Fuji Vivid Real Color',
    category: 'Camera & Film',
    hint: 'Punchy authentic natural saturation that jumps off light & dark feeds',
    keywords: ['fuji', 'vibrant', 'vivid', 'colorful', 'punchy', 'ctr'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Energetic real-world scene rich with natural physical color accents — deep greenery, warm terracotta or oak wood, clear blue sky through tall windows.',
    cameraAndLighting:
      'Inspired by Fujifilm Provia/Velvia daylight color rendition, 35mm f/2.0, rich authentic color saturation without artificial neon filters, crisp sunlit clarity.',
  },
  {
    id: 'macro-shallow-dof',
    label: '100mm Macro Detail',
    category: 'Camera & Film',
    hint: 'Tactile close-up of real hardware, desk craft & warm natural textures',
    keywords: ['macro', 'detail', 'closeup', 'tactile', 'texture', 'hardware'],
    sceneMode: 'auto-workspace',
    sceneOverlay:
      'Tactile macro editorial close-up focusing tightly on a real physical detail of the workspace — brushed aluminum smartphone edge, microphone grille, leather notebook grain, or watch cuff.',
    cameraAndLighting:
      '100mm f/2.8 macro prime lens, paper-thin focal plane, crisp real-world material grain and warm sunlit bokeh.',
  },

  // ── 7. High-CTR Framing (8) ───────────────────────────────────────────────
  {
    id: 'rule-of-thirds-hero',
    label: 'Rule-of-Thirds Hero',
    category: 'High-CTR Framing',
    hint: 'Clean subject on the right third with breathable architectural space',
    keywords: ['rule of thirds', 'hero', 'banner', 'composition', 'clean', 'ctr'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Purpose-composed widescreen blog header placing the main human subject cleanly along the right third of the frame with balanced, uncluttered sunlit architectural space on the left.',
    cameraAndLighting:
      '50mm f/1.8 editorial framing, crystal-clear visual hierarchy built for 16:9 blog cards and OpenGraph previews.',
  },
  {
    id: 'before-after-contrast',
    label: 'Calm vs. Hustle Story',
    category: 'High-CTR Framing',
    hint: 'Visual storytelling: calm composed leader anchored amidst busy office',
    keywords: ['contrast', 'story', 'calm', 'automation', 'focus', 'visual hook'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Storytelling editorial frame showing one calm, smiling founder seated effortlessly at a clean sunlit desk while softly motion-blurred city/office activity flows behind them — visually capturing effortless automation.',
    cameraAndLighting:
      '35mm f/2.0 slower-shutter storytelling composition, razor-sharp calm subject contrasting against natural background movement, bright editorial color.',
  },
  {
    id: 'close-up-expression',
    label: 'Breakthrough Expression',
    category: 'High-CTR Framing',
    hint: 'Authentic human moment of delight or insight — proven blog CTR booster',
    keywords: ['expression', 'smile', 'human', 'face', 'ctr', 'emotion', 'click'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Tight candid editorial close-up capturing a genuine, warm micro-expression of breakthrough insight or quiet confidence as a founder listens on a live call in bright natural window light.',
    cameraAndLighting:
      '85mm f/1.8 tight editorial framing, sharp sparkling eye contact slightly off-axis, natural skin texture, unmistakable human warmth that drives clicks.',
  },
  {
    id: 'action-motion-blur',
    label: 'Dynamic Speed Motion',
    category: 'High-CTR Framing',
    hint: 'Sharp subject anchored with subtle real-world motion blur (speed-to-lead)',
    keywords: ['speed', 'fast', 'motion', 'latency', 'energy', 'dynamic'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Dynamic editorial street-and-lobby photograph of a sharp, focused founder walking briskly with a smartphone in hand while pedestrians and city glass pass in subtle authentic motion blur behind them.',
    cameraAndLighting:
      '35mm tracking-pan documentary shot, crisp focal lock on subject with organic directional motion energy, bright urban daylight.',
  },
  {
    id: 'over-shoulder-pov',
    label: 'Over-the-Shoulder POV',
    category: 'High-CTR Framing',
    hint: 'Immersive first-person perspective looking into a sunlit live workflow',
    keywords: ['pov', 'over shoulder', 'perspective', 'immersive', 'hands', 'real'],
    sceneMode: 'auto-editorial',
    sceneOverlay:
      'Immersive over-the-shoulder editorial perspective looking past a real founder into their sunlit modern workspace as they handle a live call on a smartphone beside an open laptop (screen softly angled/blurred).',
    cameraAndLighting:
      '35mm f/2.0 intimate documentary perspective, foreground shoulder softly out of focus pulling viewer eyes directly into the sunlit action.',
  },
  {
    id: 'architectural-wide',
    label: 'Grand Enterprise Scale',
    category: 'High-CTR Framing',
    hint: 'Wide sunlit glass atrium conveying enterprise scale and authority',
    keywords: ['wide', 'architecture', 'enterprise', 'scale', 'atrium', 'big'],
    sceneMode: 'fixed',
    sceneOverlay:
      'Expansive architectural editorial wide shot inside a soaring sunlit glass-and-timber modern headquarters atrium with two sharp professionals conversing calmly in the midground.',
    cameraAndLighting:
      '24mm f/4 architectural editorial lens, sweeping natural daylight beams, crisp vertical lines and authoritative enterprise presence.',
  },
  {
    id: 'eye-level-interview',
    label: 'Docuseries Interview',
    category: 'High-CTR Framing',
    hint: 'Netflix-docuseries off-camera interview frame in authentic real office',
    keywords: ['documentary', 'netflix', 'interview', 'authority', 'storytelling', 'expert'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Authentic high-budget documentary interview frame: an articulate founder seated in a lived-in sunlit architectural office speaking naturally toward an off-camera interviewer, warm practical lamp and bookshelf depth behind.',
    cameraAndLighting:
      'Cinema-documentary 50mm f/1.8 framing, soft directional key light with subtle negative fill, authentic conversational authority.',
  },
  {
    id: 'split-lighting-bold',
    label: 'Bold Rim-Light Pop',
    category: 'High-CTR Framing',
    hint: 'Rich dark architectural backdrop with crisp sunlit warm rim edge',
    keywords: ['bold', 'dark', 'rim light', 'contrast', 'sleek', 'standout'],
    sceneMode: 'auto-founder',
    sceneOverlay:
      'Striking editorial photograph inside a refined dark-walnut and charcoal architectural studio where crisp warm natural window light carves a bright rim highlight across the subject and real desk objects.',
    cameraAndLighting:
      '50mm f/1.8 studio-natural directional rim lighting, rich dark architectural tones contrasting with luminous warm sunlit skin and wood — zero neon or CGI.',
  },
] as const satisfies readonly CoverStyleDefinition[]

export type CoverImageStyle = (typeof COVER_IMAGE_STYLE_OPTIONS)[number]['id']
export type CoverStyleEntry = (typeof COVER_IMAGE_STYLE_OPTIONS)[number]

export const QUICK_CTR_STYLE_IDS: readonly CoverImageStyle[] = [
  'editorial-photo',
  'candid-phone-call',
  'founder-studio',
  'real-workspace',
  'kodak-portra-400',
]

export function getCoverStyleById(styleId?: string | null): CoverStyleEntry {
  if (!styleId) return COVER_IMAGE_STYLE_OPTIONS[0]
  return (
    COVER_IMAGE_STYLE_OPTIONS.find((opt) => opt.id === styleId) ||
    COVER_IMAGE_STYLE_OPTIONS[0]
  )
}

const ABSTRACT_SLOP_PATTERN =
  /\b(glassmorph\w*|3d\s+render|3d\s+abstract|abstract\s+art|abstract\s+waves?|acoustic\s+waveform|glowing\s+waveform|hologram|holographic|cyberpunk|neon\s+glow|glowing\s+brain|neural\s+network\s+nodes?|floating\s+icons?|sci-fi\s+robot|futuristic\s+robot|luminous\s+electric\s+blue,\s*violet)\b/i

const EXPLICIT_NON_PHOTO_PATTERN =
  /\b(watercolor|oil\s+painting|pencil\s+sketch|hand-drawn|cartoon|anime|comic\s+book|pixel\s+art|flat\s+vector|isometric\s+diagram|wireframe\s+diagram|architecture\s+diagram)\b/i

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTopHeadings(md: string, max = 3): string[] {
  const headings: string[] = []
  const regex = /^#{2,3}\s+(.+)$/gm
  let match: RegExpExecArray | null = null
  while ((match = regex.exec(md)) !== null && headings.length < max) {
    const clean = match[1].replace(/[*_`[\]()]/g, '').trim()
    if (clean && !/^sources?\b/i.test(clean)) {
      headings.push(clean)
    }
  }
  return headings
}

type AutoSceneBucket = 'auto-editorial' | 'auto-founder' | 'auto-workspace'

interface ScenePreset {
  keywords: RegExp
  scenes: Record<AutoSceneBucket, string>
}

const INDUSTRY_SCENE_PRESETS: ScenePreset[] = [
  {
    keywords: /\b(real\s*estate|realtor|property|properties|brokerage|listing|homebuyer|mortgage|housing)\b/i,
    scenes: {
      'auto-editorial':
        'A sharp real estate advisor standing inside a sunlit modern glass-and-oak architectural home, smiling warmly during a live client phone call on a smartphone while holding a slim tablet, golden-hour daylight streaming across hardwood floors with residential greenery softly blurred outside.',
      'auto-founder':
        'A confident real estate brokerage founder seated in a bright contemporary office with tall windows and architectural floorplans on the wooden desk, speaking naturally on a smartphone call beside an open aluminum laptop.',
      'auto-workspace':
        'A crisp natural-light editorial photograph of a real estate agent desk by a sunny window: a modern smartphone on an active call (screen softly out of focus), brass house keys, rolled architectural home blueprints, ceramic espresso cup, and open laptop on warm walnut wood.',
    },
  },
  {
    keywords: /\b(solar|roofing|hvac|plumb\w*|home\s+services?|contractor|dispatch|clean\s+energy|rooftop)\b/i,
    scenes: {
      'auto-editorial':
        'A friendly solar energy consultant in smart outdoor attire standing beside a sunlit modern residential home with rooftop solar panels visible behind them, having an engaging phone call with a homeowner while holding a clipboard tablet under warm afternoon sunlight.',
      'auto-founder':
        'A home-services operations manager inside a bright modern wood-and-glass dispatch office, wearing a sleek wireless earpiece while speaking with a customer beside an open laptop and sunlit indoor plants.',
      'auto-workspace':
        'A photorealistic sunlit desk scene for a solar and home-services team: a modern smartphone beside a sleek wireless headset, rolled architectural site plans, open laptop, and matte ceramic coffee mug on natural oak wood.',
    },
  },
  {
    keywords: /\b(health\w*|medical|dental|dentist|clinic|patient|hospital|hipaa|doctor|physician|triage)\b/i,
    scenes: {
      'auto-editorial':
        'A warm, composed medical clinic coordinator at a bright contemporary reception desk with soft daylight and indoor plants, smiling genuinely during a calm live patient call while a sleek modern office phone and minimalist monitor sit neatly in frame.',
      'auto-founder':
        'A confident healthcare practice director in neat clinical attire inside a sunlit modern consultation office, speaking clearly through a lightweight wireless headset beside an organized oak desk.',
      'auto-workspace':
        'A clean bright editorial photograph of a contemporary clinic workspace in morning daylight: a sleek modern desk phone handset, neatly coiled stethoscope beside an aluminum laptop, notebook, and soft sunlit greenery in the background.',
    },
  },
  {
    keywords: /\b(meeting\s+notes?|dictation|transcrib\w*|transcript|podcast|microphone|voice\s+notes?|elevenai|elevenlabs)\b/i,
    scenes: {
      'auto-editorial':
        'Two sharp startup leaders across a sunlit wooden conference table having a candid, animated business meeting while a sleek smartphone and compact tabletop studio microphone sit naturally between them, laptops open and warm coffee cups on the table.',
      'auto-founder':
        'A candid editorial portrait of a tech founder speaking warmly toward a broadcast-quality matte-black studio microphone in a sunlit acoustic wood-slat office, open laptop nearby, authentic expression and shallow depth of field.',
      'auto-workspace':
        'A high-detail photorealistic close-up of a matte-black studio condenser microphone on a desk arm beside wireless over-ear headphones, a sleek smartphone, leather notebook, and open aluminum laptop bathed in warm morning window light.',
    },
  },
  {
    keywords: /\b(sales|outbound|cold\s+call\w*|sdr|pipeline|revenue|prospect\w*|closing|lead\s+qualif\w*|conversion|speed-to-lead|follow-up)\b/i,
    scenes: {
      'auto-editorial':
        'An energized sales director or startup founder in a bright glass-walled modern office overlooking a sunlit city skyline, leaning slightly forward at a clean oak desk mid-conversation on a smartphone call with a genuine confident smile and an open laptop nearby.',
      'auto-founder':
        'An authentic documentary portrait of a B2B founder in smart-casual attire inside a warm sunlit loft office, speaking expressively during a live prospect call with a notebook and sleek laptop open on the wooden desk.',
      'auto-workspace':
        'A crisp morning-light editorial photograph of a high-output sales desk: flagship smartphone resting on an open leather notebook beside a sleek wireless headset, aluminum laptop, pen, and iced coffee glass on sunlit walnut wood.',
    },
  },
  {
    keywords: /\b(customer\s+support|helpdesk|support\s+team|ticket|receptionist|ivr|call\s+center|scheduling|appointment|booking)\b/i,
    scenes: {
      'auto-editorial':
        'A calm, smiling customer experience lead in a bright contemporary Scandinavian-style office wearing a lightweight wireless headset, speaking naturally during a live customer conversation with warm sunlight and leafy indoor plants softly blurred behind.',
      'auto-founder':
        'A candid editorial portrait of a customer operations manager at a bright sunlit studio desk with a sleek wireless headset and desktop microphone, relaxed confident demeanor and authentic natural lighting.',
      'auto-workspace':
        'A bright photorealistic photograph of an inviting modern front desk: sleek office handset, minimalist wireless headset resting beside an open laptop, paper day-planner, and warm sunlight casting soft natural shadows.',
    },
  },
  {
    keywords: /\b(e-?commerce|shopify|retail|order\s+status|storefront|warehouse|logistics|shipping|fulfillment)\b/i,
    scenes: {
      'auto-editorial':
        'A sharp modern e-commerce brand founder standing in a sunlit minimalist fulfillment studio, smiling while taking a live customer call on a smartphone with neatly stacked kraft shipping boxes and bright shelving softly blurred in the background.',
      'auto-founder':
        'A candid editorial portrait of a direct-to-consumer founder seated at a bright birch studio table reviewing operations on a laptop while speaking on wireless earbuds in crisp natural daylight.',
      'auto-workspace':
        'A natural-light studio photograph of an e-commerce founder desk: flagship smartphone, minimalist kraft shipping packages, stainless scissors, open aluminum laptop, and warm coffee mug on clean light wood.',
    },
  },
  {
    keywords: /\b(finance|financial|insurance|legal|law\s+firm|consulting|advisory|enterprise|boardroom|cfo|executive|competitive\s+moat)\b/i,
    scenes: {
      'auto-editorial':
        'Two sharp business executives in modern tailored attire having an engaged strategy discussion across a sunlit glass boardroom table with sleek laptops and ceramic espresso cups, soft city architecture visible through floor-to-ceiling windows.',
      'auto-founder':
        'An authoritative magazine-style portrait of an executive consultant standing near tall sunlit office windows during a focused phone call, crisp architectural daylight and authentic natural textures.',
      'auto-workspace':
        'A refined photorealistic still life on an executive oak conference table in natural daylight: modern smartphone, dark leather portfolio, fountain pen, ceramic espresso cup, and closed aluminum laptop with soft glass office depth behind.',
    },
  },
  {
    keywords: /\b(webrtc|sip|telephony|latency|vapi|retell|twilio|n8n|webhook|crm|api|engineer\w*|developer|architect\w*|pipeline|infrastructure|code|llm|model)\b/i,
    scenes: {
      'auto-editorial':
        'A candid documentary photograph of a focused software engineer at a clean sunlit studio desk with a crisp dual-monitor workstation, matte-black desktop microphone, and smartphone held while testing a live voice call, warm natural window light from the side and shallow depth of field.',
      'auto-founder':
        'An authentic editorial portrait of an AI systems engineer in smart-casual attire inside a sunlit brick-and-glass studio office, holding a smartphone during a live call test beside an open laptop and desktop studio microphone.',
      'auto-workspace':
        'A sharp photorealistic workstation photograph in crisp natural daylight: matte-black studio microphone on a desk arm, flagship smartphone on a minimalist dock, mechanical keyboard, aluminum laptop, and ceramic mug beside a sunny studio window.',
    },
  },
]

const DEFAULT_SCENES: Record<AutoSceneBucket, string> = {
  'auto-editorial':
    'A candid magazine-grade editorial photograph of a confident business founder in a bright modern glass-and-wood studio office, engaged in a natural live phone conversation on a smartphone with an open laptop and espresso cup on the oak desk, warm natural daylight and shallow depth of field.',
  'auto-founder':
    'An authentic documentary editorial portrait of a modern technology founder in smart-casual attire seated near tall sunlit office windows with a sleek laptop and studio desk microphone nearby, warm natural light and confident expression.',
  'auto-workspace':
    'A crisp natural-light editorial photograph of a modern executive desk: flagship smartphone, sleek wireless headset, aluminum laptop, open hardcover notebook, and ceramic coffee cup arranged naturally on warm oak wood with bright sunlit greenery softly blurred behind.',
}

function selectIndustryScene(combinedText: string, bucket: AutoSceneBucket): string {
  for (const preset of INDUSTRY_SCENE_PRESETS) {
    if (preset.keywords.test(combinedText)) {
      return preset.scenes[bucket]
    }
  }
  return DEFAULT_SCENES[bucket]
}

const DEFAULT_PHOTOGRAPHY_DIRECTION =
  'Photography direction: authentic editorial magazine photography (Bloomberg Businessweek / Fast Company / Wired aesthetic), widescreen 16:9 composition, shot on a full-frame 35mm camera with a 50mm f/1.8 lens, natural daylight with crisp subject-background separation, rich natural skin tones and real physical textures, strong focal subject and visual contrast that stands out at blog card thumbnail size.'

const STRICT_REALISM_RULES =
  'Strict rules: MUST look like a real photograph captured on a physical camera. NO abstract art, NO 3D renders, NO glassmorphism, NO glowing neon waveforms, NO holograms, NO glowing brains, NO sci-fi robots, NO floating UI graphics, NO purple/cyan AI cliché backgrounds, and NO text, NO words, NO letters, NO numbers, NO watermarks, NO readable screens, and NO brand logos anywhere in the image.'

export function isAbstractSlopPrompt(prompt: string): boolean {
  const positiveOnly = prompt.replace(
    /\b(?:strictly\s+no|strictly\s+forbidden|avoid|never|without|zero|not|no)\s+[^.;!\n]+/gi,
    ' '
  )
  return ABSTRACT_SLOP_PATTERN.test(positiveOnly)
}

function composeStyledScene(combinedText: string, styleDef: CoverStyleDefinition): string {
  if (styleDef.sceneMode === 'fixed') {
    return styleDef.sceneOverlay
  }
  const industryScene = selectIndustryScene(combinedText, styleDef.sceneMode)
  return `${industryScene} ${styleDef.sceneOverlay}`
}

export function buildCoverPromptFromBlog(input: {
  title?: string | null
  excerpt?: string | null
  content?: string | null
  style?: CoverImageStyle
}): string {
  const title = (input.title || '').trim()
  const excerpt = (input.excerpt || '').trim()
  const content = (input.content || '').trim()
  const styleDef = getCoverStyleById(input.style)

  if (!title && !excerpt && !content) {
    return ''
  }

  const headings = content ? extractTopHeadings(content, 3) : []
  const bodySnippet = !excerpt && content ? stripMarkdown(content).slice(0, 220) : ''

  const combinedText = [title, excerpt, headings.join(' '), bodySnippet].filter(Boolean).join(' ')
  const realScene = composeStyledScene(combinedText, styleDef)

  const contextParts: string[] = []
  if (title) contextParts.push(`Article topic: "${title}".`)
  if (excerpt) contextParts.push(`Story context: ${excerpt.slice(0, 220)}.`)
  else if (bodySnippet) contextParts.push(`Story context: ${bodySnippet}.`)
  if (headings.length > 0) {
    contextParts.push(`Key themes: ${headings.join('; ')}.`)
  }

  return [
    `Create a candid, photorealistic widescreen (16:9) editorial photograph in "${styleDef.label}" style for a high-click-through business & AI blog cover.`,
    `Real-world scene: ${realScene}`,
    ...contextParts,
    `Photography & lighting: ${styleDef.cameraAndLighting}`,
    STRICT_REALISM_RULES,
  ].join(' ')
}

export function buildCoverPromptFromPortfolio(input: {
  title?: string | null
  industryTag?: string | null
  description?: string | null
  style?: CoverImageStyle
}): string {
  const title = (input.title || '').trim()
  const industry = (input.industryTag || '').trim()
  const desc = (input.description || '').trim()
  const styleDef = getCoverStyleById(input.style)

  if (!title && !industry && !desc) {
    return ''
  }

  const combinedText = [title, industry, desc].filter(Boolean).join(' ')
  const realScene = composeStyledScene(combinedText, styleDef)

  const contextParts: string[] = []
  if (title) contextParts.push(`Case study project: "${title}".`)
  if (industry) contextParts.push(`Industry domain: ${industry}.`)
  if (desc) contextParts.push(`Context: ${desc.slice(0, 220)}.`)

  return [
    `Create a photorealistic widescreen (16:9) editorial photograph in "${styleDef.label}" style for a real-world enterprise AI voice case study cover.`,
    `Real-world scene: ${realScene}`,
    ...contextParts,
    `Photography & lighting: ${styleDef.cameraAndLighting}`,
    STRICT_REALISM_RULES,
  ].join(' ')
}

/**
 * Ensures an LLM-provided blog cover prompt produces genuine photography rather than
 * abstract 3D/holographic AI clichés. If the LLM slipped into abstract tropes, falls
 * back to our industry-matched photorealistic scene prompt built from the article.
 */
export function ensurePhotorealisticCoverPrompt(
  candidatePrompt: string | null | undefined,
  blogContext: {
    title?: string | null
    excerpt?: string | null
    content?: string | null
    style?: CoverImageStyle
  }
): string {
  const clean = (candidatePrompt || '').trim()
  if (!clean) {
    return buildCoverPromptFromBlog(blogContext)
  }
  if (/NO abstract art/i.test(clean) && !isAbstractSlopPrompt(clean)) {
    return clean
  }
  if (isAbstractSlopPrompt(clean)) {
    return buildCoverPromptFromBlog(blogContext)
  }
  return `${clean} ${DEFAULT_PHOTOGRAPHY_DIRECTION} ${STRICT_REALISM_RULES}`
}

/**
 * Applied on `/api/generate-image` so even brief manual prompts generate authentic,
 * high-CTR photography instead of abstract 3D graphics (unless the admin explicitly
 * asks for a non-photographic style like a diagram or painting).
 */
export function enforceRealismOnImagePrompt(rawPrompt: string): string {
  const clean = rawPrompt.trim()
  if (!clean) return ''

  if (EXPLICIT_NON_PHOTO_PATTERN.test(clean)) {
    return clean
  }

  if (/NO abstract art/i.test(clean)) {
    return clean
  }

  const guard =
    ' Render as a genuine, photorealistic 16:9 widescreen editorial photograph shot on a 35mm full-frame camera (50mm f/1.8 lens) with real people or real physical objects, natural daylight, authentic textures, and strong visual contrast for high click-through. STRICTLY NO abstract art, NO 3D renders, NO glassmorphism, NO glowing neon waveforms, NO holograms, NO sci-fi robots, and NO text, NO words, NO letters, or logos anywhere in the image.'

  if (clean.length + guard.length <= 2480) {
    return `${clean}${guard}`
  }
  return `${clean.slice(0, 2480 - guard.length).trim()}${guard}`
}
