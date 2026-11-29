export interface PostureStep {
  key: 'takbir' | 'qiyam' | 'ruku' | 'sajdah' | 'tashahhud';
  stepEn: string;
  stepBn: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
}

export const FEMALE_POSTURE_STEPS: PostureStep[] = [
  {
    key: 'takbir',
    stepEn: 'Step 1 • Takbir Tahrimah',
    stepBn: 'ধাপ ১ • তাকবিরে তাহরিমা',
    titleEn: 'Raising Hands to Shoulder Level',
    titleBn: 'কাঁধ বরাবর হাত উঠানো',
    descEn:
      'Make intention (Niyyah), raise both hands inside the shawl/hijab up to shoulder level with palms facing Qibla, and say “Allahu Akbar” to begin Salah.',
    descBn:
      'নিয়ত করে চাদর বা ওড়নার ভেতর থেকে উভয় হাত কাঁধ বরাবর উঠিয়ে “আল্লাহু আকবার” বলে নামাজ শুরু করবেন। হাতের তালু কিবলামুখী থাকবে।',
  },
  {
    key: 'qiyam',
    stepEn: 'Step 2 • Qiyam (Standing & Folding Hands)',
    stepBn: 'ধাপ ২ • কিয়াম (দাঁড়ানো ও হাত বাঁধা)',
    titleEn: 'Placing Hands Gently on the Chest',
    titleBn: 'বুকের ওপর হাত বাঁধা',
    descEn:
      'Stand with feet close together and place the palm of the right hand gently over the back of the left hand upon the chest (without gripping the wrist).',
    descBn:
      'দুই পা মিলিয়ে দাঁড়াবেন এবং বুকের ওপর বাম হাতের পিঠের ওপর ডান হাতের তালু স্বাভাবিকভাবে রাখবেন (পুরুষদের মতো আঙুল দিয়ে কবজি চেপে ধরবেন না)।',
  },
  {
    key: 'ruku',
    stepEn: 'Step 3 • Ruku (Bowing)',
    stepBn: 'ধাপ ৩ • রুকু',
    titleEn: 'Slight Bow Reaching the Knees',
    titleBn: 'হালকা ঝুঁকে হাঁটু স্পর্শ করা',
    descEn:
      'Bend slightly just enough so the hands reach the knees without keeping the back fully flat. Keep fingers together on the knees and elbows tucked close to the sides.',
    descBn:
      'রুকুতে পিঠ পুরোপুরি সমান্তরাল না করে হাত হাঁটু পর্যন্ত পৌঁছায় পরিমাণ সামান্য ঝুঁকবেন। হাতের আঙুলগুলো মিলিয়ে হাঁটুর ওপর রাখবেন এবং কনুই পাঁজরের সাথে মিলিয়ে রাখবেন।',
  },
  {
    key: 'sajdah',
    stepEn: 'Step 4 • Sajdah (Prostration)',
    stepBn: 'ধাপ ৪ • সিজদা',
    titleEn: 'Compact Prostration with Elbows Grounded',
    titleBn: 'জড়সড় হয়ে কনুই মাটিতে বিছানো',
    descEn:
      'Prostrate compactly with the stomach close to the thighs, arms tucked to the sides, and both forearms/elbows resting on the ground, extending both feet to the right.',
    descBn:
      'সিজদায় পেট উরুর সাথে, বাহু পাঁজরের সাথে এবং উভয় কনুই মাটির সাথে মিলিয়ে জড়সড় হয়ে সিজদা করবেন। উভয় পা ডান দিকে বের করে মাটিতে বিছিয়ে রাখবেন।',
  },
  {
    key: 'tashahhud',
    stepEn: 'Step 5 • Sitting & Tashahhud',
    stepBn: 'ধাপ ৫ • বৈঠক ও তাশাহহুদ',
    titleEn: 'Sitting on the Left Hip',
    titleBn: 'বাম নিতম্বের ওপর বসা',
    descEn:
      'Sit on the left hip with both feet extended out toward the right side, placing the hands with fingers together upon the thighs/knees.',
    descBn:
      'বৈঠকে বাম নিতম্বের ওপর বসে উভয় পা ডান দিকে বের করে রাখবেন এবং হাতের আঙুলগুলো মিলিয়ে হাঁটুর ওপর রাখবেন।',
  },
];

export const MALE_POSTURE_STEPS: PostureStep[] = [
  {
    key: 'takbir',
    stepEn: 'Step 1 • Takbir Tahrimah',
    stepBn: 'ধাপ ১ • তাকবিরে তাহরিমা',
    titleEn: 'Raising Hands to Earlobes',
    titleBn: 'কানের লতি পর্যন্ত হাত উঠানো',
    descEn:
      'Face the Qibla, raise both hands up to the earlobes with palms facing Qibla, and say “Allahu Akbar” to enter into Salah.',
    descBn:
      'কিবলামুখী হয়ে উভয় হাত কানের লতি বরাবর উঠিয়ে (হাতের তালু কিবলামুখী রেখে) “আল্লাহু আকবার” বলে তাকবিরে তাহরিমা বাঁধবেন।',
  },
  {
    key: 'qiyam',
    stepEn: 'Step 2 • Qiyam (Standing & Folding Hands)',
    stepBn: 'ধাপ ২ • কিয়াম (দাঁড়ানো ও হাত বাঁধা)',
    titleEn: 'Folding Hands Below the Navel',
    titleBn: 'নাভির নিচে হাত বাঁধা',
    descEn:
      'Stand with roughly four fingers of space between the feet. Grip the left wrist with the thumb and little finger of the right hand below the navel.',
    descBn:
      'দুই পায়ের মাঝে প্রায় চার আঙুল পরিমাণ ফাঁকা রেখে দাঁড়াবেন। ডান হাতের বৃদ্ধাঙ্গুলি ও কনিষ্ঠা আঙুল দিয়ে বাম হাতের কবজি ধরে নাভির নিচে হাত বাঁধবেন।',
  },
  {
    key: 'ruku',
    stepEn: 'Step 3 • Ruku (Bowing)',
    stepBn: 'ধাপ ৩ • রুকু',
    titleEn: 'Keeping Back and Head Straight Level',
    titleBn: 'পিঠ ও মাথা সোজা সমান্তরাল রাখা',
    descEn:
      'Bow so the back and head form a straight level plane, grasp both knees firmly with spread fingers, and keep elbows away from the ribs.',
    descBn:
      'রুকুতে মাথা ও পিঠ একদম সমান্তরাল রাখবেন, হাতের আঙুলগুলো ফাঁকা করে উভয় হাঁটু শক্ত করে ধরবেন এবং কনুই পাঁজর থেকে ফাঁকা রাখবেন।',
  },
  {
    key: 'sajdah',
    stepEn: 'Step 4 • Sajdah (Prostration)',
    stepBn: 'ধাপ ৪ • সিজদা',
    titleEn: 'Elbows Raised & Stomach Away from Thighs',
    titleBn: 'কনুই উঁচু ও পেট উরু থেকে আলাদা রাখা',
    descEn:
      'Place both palms on the ground aligned with the ears, keep elbows raised off the floor, stomach separated from thighs, and toes facing Qibla.',
    descBn:
      'সিজদায় উভয় হাতের তালু কানের বরাবর মাটিতে রেখে কনুই মাটি থেকে উঁচু রাখবেন, পেট উরু থেকে এবং বাহু পাঁজর থেকে ফাঁকা রাখবেন। পায়ের আঙুল কিবলামুখী থাকবে।',
  },
  {
    key: 'tashahhud',
    stepEn: 'Step 5 • Sitting & Tashahhud',
    stepBn: 'ধাপ ৫ • বৈঠক ও তাশাহহুদ',
    titleEn: 'Sitting on Left Foot with Right Foot Upright',
    titleBn: 'বাম পা বিছিয়ে ডান পা খাড়া রাখা',
    descEn:
      'Flatten the left foot and sit upon it while keeping the right foot upright with toes pointing toward Qibla, resting hands naturally on the thighs.',
    descBn:
      'বাম পা বিছিয়ে তার ওপর বসবেন এবং ডান পা খাড়া রেখে আঙুলগুলো কিবলামুখী রাখবেন। হাত উরুর ওপর স্বাভাবিকভাবে রাখবেন।',
  },
];
