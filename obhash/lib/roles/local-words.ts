// Words people in Bangladesh use for these jobs, which the O*NET titles do not have. Kept in code, so no database change is needed.
// Test a change with `npm run eval:search`.

export interface LocalWords {
  /** Other names for the job, split by commas. Shown to the learner as "also called" */
  names: string;
  /** Plain words for what the person does, so "take care of children" finds the job. Never shown */
  about?: string;
}

export const LOCAL_WORDS: Readonly<Record<string, LocalWords>> = {
  // Tailors, Dressmakers, and Custom Sewers
  "onet-51-6052-00": { names: "darji, dorji, tailor master, tailoring, দর্জি", about: "sew stitch make clothes dresses blouse panjabi" },
  // Sewing Machine Operators
  "onet-51-6031-00": { names: "garments worker, garment worker, garments job, rmg worker, sewing operator, গার্মেন্টস কর্মী, পোশাক শ্রমিক", about: "sew stitch make clothes garments factory" },
  // Textile Cutting Machine Setters, Operators, and Tenders
  "onet-51-6062-00": { names: "cutting master, কাটিং মাস্টার", about: "cut cloth fabric garments" },
  // Inspectors, Testers, Sorters, Samplers, and Weighers
  "onet-51-9061-00": { names: "quality inspector garments, garments qc, qc inspector", about: "check quality products factory" },
  // First-Line Supervisors of Production and Operating Workers
  "onet-51-1011-00": { names: "line chief, production supervisor, floor incharge, লাইন চিফ" },
  // Helpers--Production Workers
  "onet-51-9198-00": { names: "factory worker, karkhana worker, কারখানার শ্রমিক", about: "factory" },
  // Wholesale and Retail Buyers, Except Farm Products
  "onet-13-1022-00": { names: "merchandiser, garments merchandiser, rmg merchandiser, buying house, মার্চেন্ডাইজার", about: "buy goods products for shops buyers" },
  // Taxi Drivers
  "onet-53-3054-00": { names: "cng driver, cng chalok, auto driver, uber driver, pathao driver, ট্যাক্সি চালক, সিএনজি চালক", about: "drive taxi car passengers people" },
  // Shuttle Drivers and Chauffeurs
  "onet-53-3053-00": { names: "private car driver, personal driver, gari chalok, driver, গাড়ি চালক, ড্রাইভার", about: "drive car for a family office" },
  // Heavy and Tractor-Trailer Truck Drivers
  "onet-53-3032-00": { names: "lorry driver, truck driver, truck chalok, covered van driver, ট্রাক চালক, ট্রাক ড্রাইভার", about: "drive big trucks lorries" },
  // Light Truck Drivers
  "onet-53-3033-00": { names: "delivery man, delivery boy, delivery rider, pickup driver, ডেলিভারি ম্যান", about: "deliver drive parcels food packages goods" },
  // Couriers and Messengers
  "onet-43-5021-00": { names: "delivery man, delivery boy, delivery rider, courier, bike rider, foodpanda rider, ডেলিভারি ম্যান, কুরিয়ার", about: "deliver parcels food packages documents bike motorcycle" },
  // Bus Drivers, Transit and Intercity
  "onet-53-3052-00": { names: "bus driver, bus chalok, বাস চালক, বাস ড্রাইভার", about: "drive bus" },
  // Bus Drivers, School
  "onet-53-3051-00": { names: "school bus driver", about: "drive school bus children" },
  // Passenger Attendants
  "onet-53-6061-00": { names: "bus helper, bus conductor, launch staff, বাস হেলপার, কন্ডাক্টর", about: "help passengers bus train" },
  // Locomotive Engineers
  "onet-53-4011-00": { names: "train driver, rail driver, ট্রেন চালক", about: "drive trains railway" },
  // Industrial Truck and Tractor Operators
  "onet-53-7051-00": { names: "forklift driver, tractor driver", about: "drive forklift warehouse" },
  // Laborers and Freight, Stock, and Material Movers, Hand
  "onet-53-7062-00": { names: "kuli, coolie, labour, porter, loader, dinmojur, কুলি, দিনমজুর", about: "carry lift load goods boxes heavy" },
  // Stockers and Order Fillers
  "onet-53-7065-00": { names: "store keeper, storekeeper, godown keeper, warehouse worker, স্টোর কিপার", about: "warehouse stock shelves shop" },
  // Shipping, Receiving, and Inventory Clerks
  "onet-43-5071-00": { names: "store keeper, storekeeper, store officer, inventory officer, স্টোর কিপার", about: "warehouse stock count goods" },
  // Captains, Mates, and Pilots of Water Vessels
  "onet-53-5021-00": { names: "majhi, boatman, launch master, sareng, ship captain, মাঝি, সারেং", about: "drive sail ship boat launch" },
  // Motorboat Operators
  "onet-53-5022-00": { names: "majhi, boatman, speedboat driver, মাঝি", about: "drive small boat" },
  // Sailors and Marine Oilers
  "onet-53-5011-00": { names: "nabik, sailor, seaman, khalasi, নাবিক, খালাসি", about: "work ship sea" },
  // Commercial Pilots
  "onet-53-2012-00": { names: "pilot, biman chalok, পাইলট", about: "fly planes aircraft helicopter" },
  // Airline Pilots, Copilots, and Flight Engineers
  "onet-53-2011-00": { names: "pilot, biman chalok, পাইলট", about: "fly planes aircraft airline" },
  // Flight Attendants
  "onet-53-2031-00": { names: "air hostess, cabin crew, biman bala, বিমানবালা, কেবিন ক্রু", about: "serve passengers planes flights travel" },
  // Brickmasons and Blockmasons
  "onet-47-2021-00": { names: "rajmistri, raj mistri, rajmistry, mason, brick mistri, রাজমিস্ত্রি", about: "build houses walls bricks" },
  // Cement Masons and Concrete Finishers
  "onet-47-2051-00": { names: "dhalai mistri, cement mistri, ঢালাই মিস্ত্রি", about: "concrete cement floors" },
  // Tile and Stone Setters
  "onet-47-2044-00": { names: "tiles mistri, tile mistri, টাইলস মিস্ত্রি", about: "lay tiles floor bathroom" },
  // Construction Laborers
  "onet-47-2061-00": { names: "construction worker, jogali, nirman sromik, labour, নির্মাণ শ্রমিক, যোগালি", about: "build building houses roads site" },
  // Reinforcing Iron and Rebar Workers
  "onet-47-2171-00": { names: "rod mistri, rod binder, রড মিস্ত্রি", about: "rod steel building" },
  // Carpenters
  "onet-47-2031-00": { names: "kath mistri, kathmistri, wood mistri, কাঠমিস্ত্রি", about: "wood make doors furniture" },
  // Cabinetmakers and Bench Carpenters
  "onet-51-7011-00": { names: "furniture mistri, kath mistri, ফার্নিচার মিস্ত্রি, কাঠমিস্ত্রি", about: "make wood furniture tables cupboards" },
  // Electricians
  "onet-47-2111-00": { names: "electric mistri, current mistri, bidyut mistri, ইলেকট্রিক মিস্ত্রি, ইলেকট্রিশিয়ান, বিদ্যুৎ মিস্ত্রি", about: "electricity fix wires wiring lights house" },
  // Electrical Power-Line Installers and Repairers
  "onet-49-9051-00": { names: "line man, lineman, লাইনম্যান", about: "electricity power lines" },
  // Plumbers, Pipefitters, and Steamfitters
  "onet-47-2152-00": { names: "pani mistri, panir mistri, pipe mistri, sanitary mistri, পানির মিস্ত্রি, প্লাম্বার, স্যানিটারি মিস্ত্রি", about: "fix water pipes taps leaks toilet" },
  // Painters, Construction and Maintenance
  "onet-47-2141-00": { names: "rong mistri, rang mistri, color mistri, painter, রং মিস্ত্রি, রঙ মিস্ত্রি", about: "paint houses walls buildings" },
  // Welders, Cutters, Solderers, and Brazers
  "onet-51-4121-00": { names: "welding mistri, jhalai mistri, ওয়েল্ডিং মিস্ত্রি, ঝালাই মিস্ত্রি", about: "join weld metal" },
  // Glaziers
  "onet-47-2121-00": { names: "glass mistri, thai mistri, গ্লাস মিস্ত্রি", about: "fit glass windows" },
  // Heating, Air Conditioning, and Refrigeration Mechanics and Installers
  "onet-49-9021-00": { names: "ac mistri, fridge mistri, ac technician, এসি মিস্ত্রি, ফ্রিজ মিস্ত্রি", about: "fix repair ac air conditioner fridge cooling" },
  // Home Appliance Repairers
  "onet-49-9031-00": { names: "fridge mistri, home appliance mistri", about: "fix repair fridge washing machine oven" },
  // Automotive Service Technicians and Mechanics
  "onet-49-3023-00": { names: "gari mistri, garage mistri, motor mechanic, car mechanic, গাড়ির মিস্ত্রি, গাড়ি মেকানিক", about: "fix repair cars engines garage" },
  // Motorcycle Mechanics
  "onet-49-3052-00": { names: "bike mechanic, honda mistri, motorcycle mistri, মোটরসাইকেল মেকানিক", about: "fix repair motorbikes motorcycles bikes" },
  // Bicycle Repairers
  "onet-49-3091-00": { names: "cycle mechanic, cycle mistri, সাইকেল মিস্ত্রি", about: "fix repair bicycles cycles bikes" },
  // Computer, Automated Teller, and Office Machine Repairers
  "onet-49-2011-00": { names: "computer mechanic, laptop repair, কম্পিউটার মেকানিক", about: "fix repair computers laptops printers" },
  // Radio, Cellular, and Tower Equipment Installers and Repairers
  "onet-49-2021-00": { names: "mobile tower technician", about: "mobile tower" },
  // Electrical and Electronics Repairers, Commercial and Industrial Equipment
  "onet-49-2094-00": { names: "electronics mistri, tv mechanic, mobile mechanic, mobile servicing, মোবাইল মেকানিক", about: "fix repair electronics mobile phones" },
  // Audiovisual Equipment Installers and Repairers
  "onet-49-2097-00": { names: "tv mechanic, tv mistri, টিভি মেকানিক", about: "fix repair tv sound speakers" },
  // Industrial Machinery Mechanics
  "onet-49-9041-00": { names: "machine mistri, factory mechanic", about: "fix repair factory machines" },
  // Maintenance and Repair Workers, General
  "onet-49-9071-00": { names: "mistri, handyman, maintenance man, মিস্ত্রি", about: "fix repair things around house building" },
  // Watch and Clock Repairers
  "onet-49-9064-00": { names: "ghori mistri, ঘড়ি মিস্ত্রি", about: "fix repair watches clocks" },
  // Locksmiths and Safe Repairers
  "onet-49-9094-00": { names: "talar mistri, chabi mistri, তালা মিস্ত্রি", about: "fix locks make keys" },
  // Septic Tank Servicers and Sewer Pipe Cleaners
  "onet-47-4071-00": { names: "methor, sewer cleaner", about: "clean drains toilets sewer" },
  // Maids and Housekeeping Cleaners
  "onet-37-2012-00": { names: "kajer bua, bua, kajer meye, kajer lok, house maid, maid, কাজের বুয়া, গৃহকর্মী", about: "clean houses rooms hotels homes" },
  // Janitors and Cleaners, Except Maids and Housekeeping Cleaners
  "onet-37-2011-00": { names: "cleaner, jharudar, peon cleaner, porichchonnota kormi, ঝাড়ুদার, পরিচ্ছন্নতাকর্মী", about: "clean offices buildings floors" },
  // Refuse and Recyclable Material Collectors
  "onet-53-7081-00": { names: "moyla wala, garbage collector, ময়লাওয়ালা", about: "collect garbage rubbish waste" },
  // Cleaners of Vehicles and Equipment
  "onet-53-7061-00": { names: "car wash", about: "wash clean cars vehicles" },
  // Laundry and Dry-Cleaning Workers
  "onet-51-6011-00": { names: "dhopa, dhobi, laundry, laundry man, ধোপা, লন্ড্রি", about: "wash iron clothes" },
  // Pressers, Textile, Garment, and Related Materials
  "onet-51-6021-00": { names: "istri man, iron man, ইস্ত্রি", about: "iron clothes" },
  // Shoe and Leather Workers and Repairers
  "onet-51-6041-00": { names: "muchi, cobbler, jutar mistri, মুচি", about: "fix repair make shoes leather" },
  // Jewelers and Precious Stone and Metal Workers
  "onet-51-9071-00": { names: "shornokar, sornokar, gold smith, sonar, স্বর্ণকার", about: "make gold jewellery jewelry ornaments rings" },
  // Potters, Manufacturing
  "onet-51-9195-05": { names: "kumar, potter, কুমার, কুমোর", about: "make clay pots" },
  // Forging Machine Setters, Operators, and Tenders, Metal and Plastic
  "onet-51-4022-00": { names: "kamar, blacksmith, কামার", about: "make iron tools" },
  // Textile Knitting and Weaving Machine Setters, Operators, and Tenders
  "onet-51-6063-00": { names: "tati, tanti, weaver, তাঁতি", about: "weave cloth saree" },
  // Butchers and Meat Cutters
  "onet-51-3021-00": { names: "koshai, kosai, butcher, কসাই", about: "cut sell meat" },
  // Bakers
  "onet-51-3011-00": { names: "baker, bakery, cake maker, রুটি কারিগর", about: "bake make cakes bread biscuits" },
  // Food Batchmakers
  "onet-51-3092-00": { names: "mishti karigor, moyra, sweet maker, ময়রা", about: "make sweets food factory" },
  // Cooks, Restaurant
  "onet-35-2014-00": { names: "baburchi, babursi, randhuni, cook, বাবুর্চি, রাঁধুনি", about: "cook make food restaurant hotel" },
  // Chefs and Head Cooks
  "onet-35-1011-00": { names: "baburchi, head baburchi, শেফ, বাবুর্চি", about: "cook make food restaurant hotel run kitchen" },
  // Cooks, Private Household
  "onet-35-2013-00": { names: "baburchi, randhuni, house cook, রাঁধুনি", about: "cook food at home for a family" },
  // Waiters and Waitresses
  "onet-35-3031-00": { names: "waiter, hotel boy, ওয়েটার", about: "serve food restaurant customers" },
  // Dishwashers
  "onet-35-9021-00": { names: "dish washer, plate washer", about: "wash dishes plates" },
  // Baristas
  "onet-35-3023-01": { names: "coffee maker", about: "make coffee tea cafe" },
  // Fast Food and Counter Workers
  "onet-35-3023-00": { names: "cha wala, tea stall, চা বিক্রেতা", about: "make sell tea fast food" },
  // Security Guards
  "onet-33-9032-00": { names: "daroyan, darwan, security, nirapotta kormi, guard, night guard, দারোয়ান, নিরাপত্তা প্রহরী, নিরাপত্তাকর্মী, সিকিউরিটি গার্ড", about: "protect guard building gate night" },
  // Police and Sheriff's Patrol Officers
  "onet-33-3051-00": { names: "police, pulish, constable, পুলিশ", about: "catch criminals protect people law" },
  // Detectives and Criminal Investigators
  "onet-33-3021-00": { names: "goyenda, detective, গোয়েন্দা", about: "solve crimes investigate" },
  // Correctional Officers and Jailers
  "onet-33-3012-00": { names: "jail guard, karagar guard, কারারক্ষী", about: "jail prison" },
  // Firefighters
  "onet-33-2011-00": { names: "fire service, fire fighter, ফায়ার সার্ভিস, দমকলকর্মী", about: "put out fires rescue people" },
  // Customs and Border Protection Officers
  "onet-33-3051-04": { names: "customs officer, কাস্টমস অফিসার", about: "border customs airport" },
  // Parking Enforcement Workers
  "onet-33-3041-00": { names: "traffic warden", about: "parking" },
  // Parking Attendants
  "onet-53-6021-00": { names: "parking man", about: "parking cars" },
  // Farmworkers and Laborers, Crop, Nursery, and Greenhouse
  "onet-45-2092-00": { names: "krishok, chashi, khet mojur, farmer, কৃষক, চাষি, চাষী", about: "grow farm vegetables rice crops plants field land" },
  // Farmers, Ranchers, and Other Agricultural Managers
  "onet-11-9013-00": { names: "krishok, chashi, khamari, farmer, farm owner, কৃষক, খামারি", about: "grow run farm vegetables rice crops cattle poultry fish" },
  // Farmworkers, Farm, Ranch, and Aquacultural Animals
  "onet-45-2093-00": { names: "rakhal, goru palon, poultry worker, cattle farmer, রাখাল, খামার শ্রমিক", about: "look after raise cows goats chickens cattle animals farm" },
  // Fishing and Hunting Workers
  "onet-45-3031-00": { names: "jele, fisherman, mach dhora, জেলে", about: "catch fish river sea" },
  // Landscaping and Groundskeeping Workers
  "onet-37-3011-00": { names: "mali, gardener, মালি", about: "look after garden plants flowers trees grass" },
  // Soil and Plant Scientists
  "onet-19-1013-00": { names: "krishibid, agriculture officer, কৃষিবিদ", about: "study soil crops plants" },
  // Clergy
  "onet-21-2011-00": { names: "imam, hujur, huzur, muazzin, purohit, khatib, ইমাম, মুয়াজ্জিন, পুরোহিত, খতিব", about: "lead prayer mosque temple church" },
  // Directors, Religious Activities and Education
  "onet-21-2021-00": { names: "madrasa teacher, hujur, islamic teacher, মাদ্রাসা শিক্ষক", about: "teach religion quran arabic" },
  // Elementary School Teachers, Except Special Education
  "onet-25-2021-00": { names: "shikkhok, shikkhika, sikkhok, primary teacher, primary school teacher, school teacher, শিক্ষক, শিক্ষিকা, প্রাইমারি শিক্ষক", about: "teach work with kids children school young" },
  // Secondary School Teachers, Except Special and Career/Technical Education
  "onet-25-2031-00": { names: "shikkhok, shikkhika, sikkhok, high school teacher, school teacher, college teacher, শিক্ষক, শিক্ষিকা", about: "teach teenagers students school" },
  // Middle School Teachers, Except Special and Career/Technical Education
  "onet-25-2022-00": { names: "shikkhok, sikkhok, school teacher, শিক্ষক", about: "teach students children school" },
  // Kindergarten Teachers, Except Special Education
  "onet-25-2012-00": { names: "kindergarten teacher, kg school teacher, শিক্ষক", about: "teach work with kids small little young children school" },
  // Preschool Teachers, Except Special Education
  "onet-25-2011-00": { names: "kg teacher, play group teacher, শিক্ষক", about: "teach work with kids small little young children" },
  // Tutors
  "onet-25-3041-00": { names: "house tutor, home tutor, private tutor, griho shikkhok, tuition, গৃহশিক্ষক, টিউটর", about: "teach students at home help homework" },
  // Teaching Assistants, Preschool, Elementary, Middle, and Secondary School, Except Special Education
  "onet-25-9042-00": { names: "teaching assistant", about: "help teacher classroom" },
  // Career/Technical Education Teachers, Postsecondary
  "onet-25-1194-00": { names: "polytechnic teacher, technical teacher", about: "teach trade skills" },
  // Education Teachers, Postsecondary
  "onet-25-1081-00": { names: "professor, oddhapok, lecturer, অধ্যাপক, প্রভাষক", about: "teach university students" },
  // Librarians and Media Collections Specialists
  "onet-25-4022-00": { names: "granthagarik, library, গ্রন্থাগারিক", about: "work with books library" },
  // Education Administrators, Kindergarten through Secondary
  "onet-11-9032-00": { names: "headmaster, head teacher, prodhan shikkhok, principal, oddhokkho, প্রধান শিক্ষক, অধ্যক্ষ", about: "run manage a school" },
  // Family Medicine Physicians
  "onet-29-1215-00": { names: "daktar, dakter, doctor, mbbs, mbbs doctor, gp doctor, chikitshok, ডাক্তার, চিকিৎসক", about: "treat help sick people patients" },
  // General Internal Medicine Physicians
  "onet-29-1216-00": { names: "daktar, dakter, doctor, mbbs, mbbs doctor, medicine doctor, chikitshok, ডাক্তার, চিকিৎসক", about: "treat help sick people patients hospital" },
  // Dentists, General
  "onet-29-1021-00": { names: "dater daktar, dant er daktar, দাঁতের ডাক্তার, দন্ত চিকিৎসক", about: "fix pull clean teeth tooth" },
  // Pediatricians, General
  "onet-29-1221-00": { names: "shishu daktar, child doctor, শিশু ডাক্তার", about: "treat sick children babies" },
  // Obstetricians and Gynecologists
  "onet-29-1218-00": { names: "gynae doctor, gaini doctor, গাইনি ডাক্তার", about: "treat women pregnant babies" },
  // Cardiologists
  "onet-29-1212-00": { names: "heart doctor, হার্টের ডাক্তার", about: "treat heart" },
  // Dermatologists
  "onet-29-1213-00": { names: "skin doctor, chormo daktar, চর্মরোগ বিশেষজ্ঞ", about: "treat skin" },
  // Ophthalmologists, Except Pediatric
  "onet-29-1241-00": { names: "eye doctor, chokher daktar, চোখের ডাক্তার", about: "treat eyes" },
  // Optometrists
  "onet-29-1041-00": { names: "eye doctor, chokher daktar, চোখের ডাক্তার", about: "test check eyes glasses" },
  // Psychiatrists
  "onet-29-1223-00": { names: "manoshik daktar, মনোরোগ বিশেষজ্ঞ", about: "treat mental illness mind" },
  // Clinical and Counseling Psychologists
  "onet-19-3033-00": { names: "psychologist, monobiggani, মনোবিজ্ঞানী", about: "talk help people with mental problems mind sad stress" },
  // Mental Health Counselors
  "onet-21-1014-00": { names: "counsellor, counselor, mental health counsellor", about: "talk listen help people with mental problems stress feelings" },
  // Veterinarians
  "onet-29-1131-00": { names: "poshu daktar, gorur daktar, vet, পশু ডাক্তার, পশু চিকিৎসক", about: "treat help work with sick animals pets cows dogs" },
  // Animal Caretakers
  "onet-39-2021-00": { names: "pet care, zoo keeper", about: "look after work with animals pets dogs cats feed care" },
  // Veterinary Assistants and Laboratory Animal Caretakers
  "onet-31-9096-00": { names: "vet assistant", about: "help look after work with animals pets care" },
  // Registered Nurses
  "onet-29-1141-00": { names: "nurse, sebika, hospital nurse, নার্স, সেবিকা", about: "help care look after sick people patients hospital" },
  // Licensed Practical and Licensed Vocational Nurses
  "onet-29-2061-00": { names: "nurse, sebika, নার্স, সেবিকা", about: "help care look after sick people patients" },
  // Nursing Assistants
  "onet-31-1131-00": { names: "aya, ward boy, nurse assistant, আয়া", about: "help care look after patients hospital" },
  // Orderlies
  "onet-31-1132-00": { names: "ward boy, ওয়ার্ড বয়", about: "move patients hospital" },
  // Midwives
  "onet-29-9099-01": { names: "dai, dhatri, midwife, দাই, ধাত্রী", about: "help deliver babies birth pregnant" },
  // Home Health Aides
  "onet-31-1121-00": { names: "caregiver, care giver, কেয়ারগিভার", about: "help care look after old elderly sick people parents at home" },
  // Personal Care Aides
  "onet-31-1122-00": { names: "caregiver, care giver, কেয়ারগিভার", about: "help care look after old elderly disabled people parents at home" },
  // Childcare Workers
  "onet-39-9011-00": { names: "aya, day care worker, baby sitter, babysitter, আয়া", about: "look after take care of children kids babies" },
  // Nannies
  "onet-39-9011-01": { names: "aya, baby sitter, babysitter, nanny, আয়া", about: "look after take care of children kids babies at home" },
  // Pharmacists
  "onet-29-1051-00": { names: "pharmacist, oushodh, ফার্মাসিস্ট", about: "medicine drugs sell give" },
  // Pharmacy Technicians
  "onet-29-2052-00": { names: "pharmacy shop, medicine shop, oshudher dokan, ঔষধের দোকান", about: "medicine drugs sell pharmacy" },
  // Sales Representatives, Wholesale and Manufacturing, Technical and Scientific Products
  "onet-41-4011-00": { names: "medical representative, mr job, pharma representative, oshudh company, মেডিকেল রিপ্রেজেন্টেটিভ", about: "sell medicine to doctors" },
  // Sales Representatives, Wholesale and Manufacturing, Except Technical and Scientific Products
  "onet-41-4012-00": { names: "sales representative, sr, sales officer, field officer sales, territory officer, সেলসম্যান, বিক্রয় প্রতিনিধি", about: "sell products to shops" },
  // Medical and Clinical Laboratory Technicians
  "onet-29-2012-00": { names: "lab technician, pathology technician, ল্যাব টেকনিশিয়ান", about: "test blood lab samples" },
  // Radiologic Technologists and Technicians
  "onet-29-2034-00": { names: "x ray technician, xray technician, এক্সরে টেকনিশিয়ান", about: "take x ray" },
  // Physical Therapists
  "onet-29-1123-00": { names: "physiotherapist, physio, ফিজিওথেরাপিস্ট", about: "help people walk move injury pain exercise" },
  // Ambulance Drivers and Attendants, Except Emergency Medical Technicians
  "onet-53-3011-00": { names: "ambulance driver, অ্যাম্বুলেন্স চালক", about: "drive ambulance" },
  // Community Health Workers
  "onet-21-1094-00": { names: "shasthya kormi, health worker, স্বাস্থ্যকর্মী", about: "visit homes village health" },
  // Social and Human Service Assistants
  "onet-21-1093-00": { names: "ngo worker, ngo kormi, ngo job, এনজিও কর্মী", about: "help poor people community" },
  // Social and Community Service Managers
  "onet-11-9151-00": { names: "ngo manager, ngo officer", about: "run community programs help poor people" },
  // Child, Family, and School Social Workers
  "onet-21-1021-00": { names: "shomaj kormi, somaj kormi, social worker, সমাজকর্মী", about: "help families children poor people problems" },
  // Lawyers
  "onet-23-1011-00": { names: "ukil, okil, advocate, barrister, ainjibi, আইনজীবী, উকিল, ব্যারিস্টার", about: "law court defend people cases argue" },
  // Judges, Magistrate Judges, and Magistrates
  "onet-23-1023-00": { names: "bicharok, bicharpoti, judge, বিচারক, বিচারপতি", about: "decide court cases" },
  // Paralegals and Legal Assistants
  "onet-23-2011-00": { names: "muhuri, law assistant, মুহুরি", about: "help lawyers law papers" },
  // Barbers
  "onet-39-5011-00": { names: "napit, napit salon, barber, নাপিত", about: "cut hair men shave beard" },
  // Hairdressers, Hairstylists, and Cosmetologists
  "onet-39-5012-00": { names: "parlour worker, parlor, beautician, beauty parlour, বিউটিশিয়ান, পার্লার", about: "cut style color hair beauty makeup" },
  // Makeup Artists, Theatrical and Performance
  "onet-39-5091-00": { names: "makeup artist, মেকআপ আর্টিস্ট", about: "do makeup brides beauty" },
  // Tellers
  "onet-43-3071-00": { names: "bank job, bank officer, banker, bank cashier, ব্যাংকার, ব্যাংক কর্মকর্তা", about: "work bank count money" },
  // Loan Officers
  "onet-13-2072-00": { names: "bank job, bank officer, banker, loan officer, ব্যাংকার, ব্যাংক কর্মকর্তা", about: "work bank give loans money" },
  // Accountants and Auditors
  "onet-13-2011-00": { names: "chartered accountant, ca, cost accountant, hishab rokkhok, accounts officer, auditor, tax consultant, হিসাবরক্ষক", about: "money numbers accounts books finance work with" },
  // Bookkeeping, Accounting, and Auditing Clerks
  "onet-43-3031-00": { names: "hishab rokkhok, accounts assistant, accounts officer, munshi, হিসাবরক্ষক", about: "money numbers accounts keep books" },
  // Tax Preparers
  "onet-13-2082-00": { names: "tax consultant, tax lawyer, কর পরামর্শক", about: "help pay file taxes" },
  // Tax Examiners and Collectors, and Revenue Agents
  "onet-13-2081-00": { names: "tax officer, kor kormokorta, কর কর্মকর্তা", about: "collect taxes" },
  // Insurance Sales Agents
  "onet-41-3021-00": { names: "bima kormi, insurance agent, বীমা কর্মী", about: "sell insurance" },
  // Data Entry Keyers
  "onet-43-9021-00": { names: "computer operator, data entry, data entry operator, কম্পিউটার অপারেটর", about: "type typing enter data computer" },
  // Word Processors and Typists
  "onet-43-9022-00": { names: "computer operator, typist, কম্পিউটার অপারেটর, টাইপিস্ট", about: "type typing documents computer" },
  // Office Clerks, General
  "onet-43-9061-00": { names: "office assistant, office sohokari, office job, peon, office staff, অফিস সহকারী, পিয়ন, কেরানি", about: "work office papers files desk" },
  // Secretaries and Administrative Assistants, Except Legal, Medical, and Executive
  "onet-43-6014-00": { names: "office assistant, office sohokari, personal assistant, pa, office job, অফিস সহকারী", about: "work office papers phone desk meetings" },
  // Executive Secretaries and Executive Administrative Assistants
  "onet-43-6011-00": { names: "personal secretary, ps, executive assistant, ব্যক্তিগত সহকারী", about: "help boss manager plan meetings" },
  // Receptionists and Information Clerks
  "onet-43-4171-00": { names: "front desk, front desk executive, reception, রিসেপশনিস্ট, অভ্যর্থনাকারী", about: "greet welcome visitors answer phone" },
  // Postal Service Mail Carriers
  "onet-43-5052-00": { names: "dak piyon, dakpion, postman, ডাকপিয়ন", about: "deliver letters post mail" },
  // Hotel, Motel, and Resort Desk Clerks
  "onet-43-4081-00": { names: "hotel receptionist, hotel front desk, hotel job", about: "work hotel guests check in" },
  // Human Resources Managers
  "onet-11-3121-00": { names: "hr manager, hr officer", about: "manage hire staff" },
  // Human Resources Specialists
  "onet-13-1071-00": { names: "hr, hr officer, hr executive, recruiter, এইচআর", about: "hire find staff people for company" },
  // Retail Salespersons
  "onet-41-2031-00": { names: "dokandar, dokan kormochari, shop assistant, showroom sales, salesman, shop keeper, shopkeeper, দোকানদার, দোকান কর্মচারী, সেলসম্যান", about: "sell help customers shop store clothes" },
  // First-Line Supervisors of Retail Sales Workers
  "onet-41-1011-00": { names: "dokandar, shop owner, shop manager, mudi dokandar, দোকানদার", about: "run manage a shop store" },
  // Cashiers
  "onet-41-2011-00": { names: "cashier, cash counter, ক্যাশিয়ার", about: "take money shop counter" },
  // Door-to-Door Sales Workers, News and Street Vendors, and Related Workers
  "onet-41-9091-00": { names: "hawker, feriwala, street vendor, হকার, ফেরিওয়ালা", about: "sell things street" },
  // Real Estate Sales Agents
  "onet-41-9022-00": { names: "jomir dalal, flat broker, real estate agent", about: "sell houses land flats property" },
  // Online Merchants
  "onet-13-1199-06": { names: "online business, online seller, f commerce, facebook shop, অনলাইন ব্যবসা", about: "sell things products online facebook" },
  // General and Operations Managers
  "onet-11-1021-00": { names: "business, bebsha, babsayi, manager, ব্যবসা, ব্যবসায়ী, ম্যানেজার", about: "run own start small business company" },
  // Chief Executives
  "onet-11-1011-00": { names: "md, ceo, managing director", about: "run lead a big company" },
  // Web Developers
  "onet-15-1254-00": { names: "website developer, wordpress developer, ওয়েব ডেভেলপার", about: "make build websites code coding" },
  // Web and Digital Interface Designers
  "onet-15-1255-00": { names: "ui ux designer, ui designer, ux designer, web designer, ওয়েব ডিজাইনার", about: "design websites apps screens" },
  // Software Engineer
  "software-engineer": { names: "app developer, android developer, programmer, coder, full stack developer, mobile app developer, game developer, সফটওয়্যার ইঞ্জিনিয়ার, প্রোগ্রামার", about: "make build write apps software code coding programs mobile games" },
  // Computer Programmers
  "onet-15-1251-00": { names: "programmer, coder, প্রোগ্রামার", about: "write code coding programs" },
  // Video Game Designers
  "onet-15-1255-01": { names: "game developer, game designer", about: "make design video games" },
  // Data Scientist
  "data-scientist": { names: "machine learning engineer, ml engineer, ai engineer, artificial intelligence", about: "ai machine learning models data train" },
  // Junior Data Analyst
  "junior-data-analyst": { names: "data analyst, excel job, power bi, ডাটা এনালিস্ট", about: "excel charts reports numbers data work with" },
  // Information Security Analysts
  "onet-15-1212-00": { names: "cyber security, ethical hacker, hacker, সাইবার সিকিউরিটি", about: "protect stop hackers computers networks" },
  // Information Security Engineers
  "onet-15-1299-05": { names: "cyber security, security engineer", about: "protect networks computers systems hackers" },
  // Penetration Testers
  "onet-15-1299-04": { names: "ethical hacker, hacker, হ্যাকার", about: "hack test break into systems" },
  // Computer User Support Specialists
  "onet-15-1232-00": { names: "it support, computer support, it officer, help desk, আইটি সাপোর্ট", about: "fix help people with computers printer" },
  // Network and Computer Systems Administrators
  "onet-15-1244-00": { names: "it officer, server admin, network admin", about: "manage servers networks" },
  // Computer Network Support Specialists
  "onet-15-1231-00": { names: "network technician, broadband technician, wifi technician, isp", about: "fix internet wifi network" },
  // Digital Marketing Associate
  "digital-marketing-associate": { names: "social media manager, facebook marketing, digital marketer, seo expert, content marketing, boosting, ডিজিটাল মার্কেটিং", about: "run ads facebook instagram pages promote brands online social media" },
  // Marketing Managers
  "onet-11-2021-00": { names: "social media manager, brand manager, marketing officer", about: "promote advertise brands products" },
  // Search Marketing Strategists
  "onet-13-1161-01": { names: "seo, seo expert", about: "google ranking websites" },
  // Graphic Designers
  "onet-27-1024-00": { names: "logo designer, photoshop, graphics designer, freelancer designer, গ্রাফিক ডিজাইনার, গ্রাফিক্স ডিজাইনার", about: "design draw logos posters banners" },
  // Film and Video Editors
  "onet-27-4032-00": { names: "video editor, youtube video editor, ভিডিও এডিটর", about: "edit make cut videos films youtube" },
  // Photographers
  "onet-27-4021-00": { names: "photographer, chobi tola, cameraman, ফটোগ্রাফার, চিত্রগ্রাহক", about: "take pictures photos weddings camera" },
  // Camera Operators, Television, Video, and Film
  "onet-27-4031-00": { names: "cameraman, videographer, ক্যামেরাম্যান", about: "film shoot record videos camera" },
  // Broadcast Announcers and Radio Disc Jockeys
  "onet-27-3011-00": { names: "news presenter, songbad pathok, rj, tv presenter, radio jockey, উপস্থাপক, সংবাদ পাঠক", about: "read news talk tv radio show" },
  // News Analysts, Reporters, and Journalists
  "onet-27-3023-00": { names: "shangbadik, sangbadik, songbadik, reporter, news presenter, সাংবাদিক, সংবাদ পাঠক", about: "write report news newspaper tv stories" },
  // Writers and Authors
  "onet-27-3043-00": { names: "lekhok, content writer, blogger, copywriter, লেখক", about: "write articles blogs books stories content" },
  // Poets, Lyricists and Creative Writers
  "onet-27-3043-05": { names: "kobi, golpo lekhok, lyricist, কবি", about: "write poems songs stories" },
  // Interpreters and Translators
  "onet-27-3091-00": { names: "onubadok, dobhashi, translator, অনুবাদক, দোভাষী", about: "translate languages" },
  // Musicians and Singers
  "onet-27-2042-00": { names: "gayok, gayika, shilpi, singer, গায়ক, গায়িকা, শিল্পী", about: "sing play music songs guitar" },
  // Actors
  "onet-27-2011-00": { names: "obhineta, obhinetri, actor, natok, model actor, অভিনেতা, অভিনেত্রী", about: "act films drama tv" },
  // Producers and Directors
  "onet-27-2012-00": { names: "film director, natok director, porichalok, পরিচালক", about: "make direct films movies drama" },
  // Dancers
  "onet-27-2031-00": { names: "nrittoshilpi, dancer, নৃত্যশিল্পী", about: "dance" },
  // Athletes and Sports Competitors
  "onet-27-2021-00": { names: "khelowar, cricketer, footballer, player, খেলোয়াড়, ক্রিকেটার", about: "play sports cricket football" },
  // Coaches and Scouts
  "onet-27-2022-00": { names: "cricket coach, football coach, koch, কোচ", about: "train teach sports players team" },
  // Fine Artists, Including Painters, Sculptors, and Illustrators
  "onet-27-1013-00": { names: "chitroshilpi, artist, painter, চিত্রশিল্পী", about: "draw paint pictures art" },
  // Fashion Designers
  "onet-27-1022-00": { names: "dress designer, fashion, ফ্যাশন ডিজাইনার", about: "design clothes dresses" },
  // Interior Designers
  "onet-27-1025-00": { names: "interior, interior decorator, ইন্টেরিয়র ডিজাইনার", about: "design decorate rooms homes houses" },
  // Architects, Except Landscape and Naval
  "onet-17-1011-00": { names: "sthopoti, architect, স্থপতি", about: "design draw buildings houses" },
  // Civil Engineers
  "onet-17-2051-00": { names: "civil engineer, prokoushli, diploma engineer civil, প্রকৌশলী, সিভিল ইঞ্জিনিয়ার", about: "design build bridges roads buildings" },
  // Electrical Engineers
  "onet-17-2071-00": { names: "electrical engineer, eee, ইলেকট্রিক্যাল ইঞ্জিনিয়ার", about: "design electricity power systems" },
  // Mechanical Engineers
  "onet-17-2141-00": { names: "mechanical engineer, মেকানিক্যাল ইঞ্জিনিয়ার", about: "design machines engines" },
  // Industrial Engineers
  "onet-17-2112-00": { names: "ie officer, garments ie, textile engineer, টেক্সটাইল ইঞ্জিনিয়ার", about: "improve factory production" },
  // Surveyors
  "onet-17-1022-00": { names: "amin, surveyor, land surveyor, আমিন, সার্ভেয়ার", about: "measure land" },
  // Architectural and Civil Drafters
  "onet-17-3011-00": { names: "autocad operator, autocad, draftsman", about: "draw building plans" },
  // Solar Photovoltaic Installers
  "onet-47-2231-00": { names: "solar mistri, solar technician, সোলার মিস্ত্রি", about: "fit put up solar panels roof" },
  // Construction Managers
  "onet-11-9021-00": { names: "site engineer, contractor, thikadar, ঠিকাদার", about: "run manage building construction site" },
  // Meeting, Convention, and Event Planners
  "onet-13-1121-00": { names: "event manager, wedding planner, event management, ইভেন্ট ম্যানেজার", about: "plan organise organize weddings events parties" },
  // Tour Guides and Escorts
  "onet-39-7011-00": { names: "tourist guide, tour guide, ট্যুর গাইড", about: "show tourists places travel" },
  // Travel Agents
  "onet-41-3041-00": { names: "travel agency, hajj agency, visa agency, ট্রাভেল এজেন্ট", about: "book tickets travel trips" },
  // Exercise Trainers and Group Fitness Instructors
  "onet-39-9031-00": { names: "gym trainer, fitness trainer, yoga teacher, জিম ট্রেইনার", about: "help people get fit exercise gym yoga" },
  // Dietitians and Nutritionists
  "onet-29-1031-00": { names: "pushtibid, nutritionist, diet expert, পুষ্টিবিদ", about: "help people eat healthy food diet lose weight" },
  // Customer Support Specialist
  "customer-support-specialist": { names: "call centre agent, call center agent, call centre job, call center job, customer care, customer care executive, কল সেন্টার, কাস্টমার কেয়ার", about: "answer help customers phone calls chat problems" },
  // Telemarketers
  "onet-41-9041-00": { names: "telesales, tele sales", about: "sell phone calls" },
  // Sales Managers
  "onet-11-2022-00": { names: "sales manager, area sales manager, asm", about: "lead sales team" },
  // Project Management Specialists
  "onet-13-1082-00": { names: "project manager, project coordinator, project officer", about: "plan run projects" },
  // Transportation, Storage, and Distribution Managers
  "onet-11-3071-00": { names: "supply chain manager, transport manager, logistics manager", about: "manage transport delivery warehouse" },
  // Chemists
  "onet-19-2031-00": { names: "chemist, rosayonbid, রসায়নবিদ", about: "mix test chemicals lab" },
  // Biologists
  "onet-19-1029-04": { names: "jibbiggani, biologist, জীববিজ্ঞানী", about: "study living things" },
  // Ushers, Lobby Attendants, and Ticket Takers
  "onet-39-3031-00": { names: "ticket checker", about: "check tickets cinema" },
  // Earth Drillers, Except Oil and Gas
  "onet-47-5023-00": { names: "tubewell mistri, টিউবওয়েল মিস্ত্রি", about: "drill dig wells" },
};
