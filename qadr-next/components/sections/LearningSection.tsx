'use client';

import { useState } from 'react';
import { useQadr } from '@/lib/app-context';
import { SoundEngine } from '@/lib/sound-engine';
import { getSalahPostureImagePath } from '@/lib/utils';

export default function LearningSection() {
  const { isEn } = useQadr();
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const isFemale = gender === 'female';

  const handleGenderChange = (nextGender: 'male' | 'female') => {
    setGender(nextGender);
    SoundEngine.playTap();
  };

  const steps = isFemale
    ? [
        {
          key: 'takbir',
          step: isEn
            ? 'Step 1 • Takbir Tahrimah'
            : 'ধাপ ১ • তাকবিরে তাহরিমা',
          title: isEn
            ? 'Raising Hands to Shoulder Level'
            : 'কাঁধ বরাবর হাত উঠানো',
          desc: isEn
            ? 'Make intention (Niyyah), raise both hands inside the shawl/hijab up to shoulder level with palms facing Qibla, and say “Allahu Akbar” to begin Salah.'
            : 'নিয়ত করে চাদর বা ওড়নার ভেতর থেকে উভয় হাত কাঁধ বরাবর উঠিয়ে “আল্লাহু আকবার” বলে নামাজ শুরু করবেন। হাতের তালু কিবলামুখী থাকবে।',
        },
        {
          key: 'qiyam',
          step: isEn
            ? 'Step 2 • Qiyam (Standing & Folding Hands)'
            : 'ধাপ ২ • কিয়াম (দাঁড়ানো ও হাত বাঁধা)',
          title: isEn
            ? 'Placing Hands Gently on the Chest'
            : 'বুকের ওপর হাত বাঁধা',
          desc: isEn
            ? 'Stand with feet close together and place the palm of the right hand gently over the back of the left hand upon the chest (without gripping the wrist).'
            : 'দুই পা মিলিয়ে দাঁড়াবেন এবং বুকের ওপর বাম হাতের পিঠের ওপর ডান হাতের তালু স্বাভাবিকভাবে রাখবেন (পুরুষদের মতো আঙুল দিয়ে কবজি চেপে ধরবেন না)।',
        },
        {
          key: 'ruku',
          step: isEn ? 'Step 3 • Ruku (Bowing)' : 'ধাপ ৩ • রুকু',
          title: isEn
            ? 'Slight Bow Reaching the Knees'
            : 'হালকা ঝুঁকে হাঁটু স্পর্শ করা',
          desc: isEn
            ? 'Bend slightly just enough so the hands reach the knees without keeping the back fully flat. Keep fingers together on the knees and elbows tucked close to the sides.'
            : 'রুকুতে পিঠ পুরোপুরি সমান্তরাল না করে হাত হাঁটু পর্যন্ত পৌঁছায় পরিমাণ সামান্য ঝুঁকবেন। হাতের আঙুলগুলো মিলিয়ে হাঁটুর ওপর রাখবেন এবং কনুই পাঁজরের সাথে মিলিয়ে রাখবেন।',
        },
        {
          key: 'sajdah',
          step: isEn ? 'Step 4 • Sajdah (Prostration)' : 'ধাপ ৪ • সিজদা',
          title: isEn
            ? 'Compact Prostration with Elbows Grounded'
            : 'জড়সড় হয়ে কনুই মাটিতে বিছানো',
          desc: isEn
            ? 'Prostrate compactly with the stomach close to the thighs, arms tucked to the sides, and both forearms/elbows resting on the ground, extending both feet to the right.'
            : 'সিজদায় পেট উরুর সাথে, বাহু পাঁজরের সাথে এবং উভয় কনুই মাটির সাথে মিলিয়ে জড়সড় হয়ে সিজদা করবেন। উভয় পা ডান দিকে বের করে মাটিতে বিছিয়ে রাখবেন।',
        },
        {
          key: 'tashahhud',
          step: isEn
            ? 'Step 5 • Sitting & Tashahhud'
            : 'ধাপ ৫ • বৈঠক ও তাশাহহুদ',
          title: isEn ? 'Sitting on the Left Hip' : 'বাম নিতম্বের ওপর বসা',
          desc: isEn
            ? 'Sit on the left hip with both feet extended out toward the right side, placing the hands with fingers together upon the thighs/knees.'
            : 'বৈঠকে বাম নিতম্বের ওপর বসে উভয় পা ডান দিকে বের করে রাখবেন এবং হাতের আঙুলগুলো মিলিয়ে হাঁটুর ওপর রাখবেন।',
        },
      ]
    : [
        {
          key: 'takbir',
          step: isEn
            ? 'Step 1 • Takbir Tahrimah'
            : 'ধাপ ১ • তাকবিরে তাহরিমা',
          title: isEn
            ? 'Raising Hands to Earlobes'
            : 'কানের লতি পর্যন্ত হাত উঠানো',
          desc: isEn
            ? 'Face the Qibla, raise both hands up to the earlobes with palms facing Qibla, and say “Allahu Akbar” to enter into Salah.'
            : 'কিবলামুখী হয়ে উভয় হাত কানের লতি বরাবর উঠিয়ে (হাতের তালু কিবলামুখী রেখে) “আল্লাহু আকবার” বলে তাকবিরে তাহরিমা বাঁধবেন।',
        },
        {
          key: 'qiyam',
          step: isEn
            ? 'Step 2 • Qiyam (Standing & Folding Hands)'
            : 'ধাপ ২ • কিয়াম (দাঁড়ানো ও হাত বাঁধা)',
          title: isEn
            ? 'Folding Hands Below the Navel'
            : 'নাভির নিচে হাত বাঁধা',
          desc: isEn
            ? 'Stand with roughly four fingers of space between the feet. Grip the left wrist with the thumb and little finger of the right hand below the navel.'
            : 'দুই পায়ের মাঝে প্রায় চার আঙুল পরিমাণ ফাঁকা রেখে দাঁড়াবেন। ডান হাতের বৃদ্ধাঙ্গুলি ও কনিষ্ঠা আঙুল দিয়ে বাম হাতের কবজি ধরে নাভির নিচে হাত বাঁধবেন।',
        },
        {
          key: 'ruku',
          step: isEn ? 'Step 3 • Ruku (Bowing)' : 'ধাপ ৩ • রুকু',
          title: isEn
            ? 'Keeping Back and Head Straight Level'
            : 'পিঠ ও মাথা সোজা সমান্তরাল রাখা',
          desc: isEn
            ? 'Bow so the back and head form a straight level plane, grasp both knees firmly with spread fingers, and keep elbows away from the ribs.'
            : 'রুকুতে মাথা ও পিঠ একদম সমান্তরাল রাখবেন, হাতের আঙুলগুলো ফাঁকা করে উভয় হাঁটু শক্ত করে ধরবেন এবং কনুই পাঁজর থেকে ফাঁকা রাখবেন।',
        },
        {
          key: 'sajdah',
          step: isEn ? 'Step 4 • Sajdah (Prostration)' : 'ধাপ ৪ • সিজদা',
          title: isEn
            ? 'Elbows Raised & Stomach Away from Thighs'
            : 'কনুই উঁচু ও পেট উরু থেকে আলাদা রাখা',
          desc: isEn
            ? 'Place both palms on the ground aligned with the ears, keep elbows raised off the floor, stomach separated from thighs, and toes facing Qibla.'
            : 'সিজদায় উভয় হাতের তালু কানের বরাবর মাটিতে রেখে কনুই মাটি থেকে উঁচু রাখবেন, পেট উরু থেকে এবং বাহু পাঁজর থেকে ফাঁকা রাখবেন। পায়ের আঙুল কিবলামুখী থাকবে।',
        },
        {
          key: 'tashahhud',
          step: isEn
            ? 'Step 5 • Sitting & Tashahhud'
            : 'ধাপ ৫ • বৈঠক ও তাশাহহুদ',
          title: isEn
            ? 'Sitting on Left Foot with Right Foot Upright'
            : 'বাম পা বিছিয়ে ডান পা খাড়া রাখা',
          desc: isEn
            ? 'Flatten the left foot and sit upon it while keeping the right foot upright with toes pointing toward Qibla, resting hands naturally on the thighs.'
            : 'বাম পা বিছিয়ে তার ওপর বসবেন এবং ডান পা খাড়া রেখে আঙুলগুলো কিবলামুখী রাখবেন। হাত উরুর ওপর স্বাভাবিকভাবে রাখবেন।',
        },
      ];

  return (
    <section
      id="sec-learning"
      className="app-section section-fade-in space-y-6"
    >
      <div className="glass-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'تَعْلِيمُ الصَّلَاةِ • SALAH LEARNING GUIDE'
                : 'تَعْلِيمُ الصَّلَاةِ • নামাজ শিক্ষা'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Authentic & Easy Salah Learning Guide'
                : 'সহীহ ও সহজ নামাজ শিক্ষা গাইড'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {isEn
                ? 'Step-by-step postures for Men & Women, Wudu & essential recitations (illustrated)'
                : 'পুরুষ ও মহিলার নামাজের ভঙ্গিমা, ওজু এবং ধারাবাহিক নিয়মাবলি (চিত্রসহ)'}
            </p>
          </div>

          {/* Male / Female Selector */}
          <div className="inline-flex p-1.5 rounded-2xl bg-black/50 border border-white/15 self-start sm:self-center shrink-0">
            <button
              id="salahGenderMaleBtn"
              type="button"
              onClick={() => handleGenderChange('male')}
              className={
                !isFemale
                  ? 'btn-bubble px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold accent-bg text-slate-950 shadow-md flex items-center gap-1.5 transition'
                  : 'btn-bubble px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-300 hover:text-white flex items-center gap-1.5 transition'
              }
            >
              <span>🧔</span>
              <span>{isEn ? 'Male (পুরুষ)' : 'পুরুষ (Male)'}</span>
            </button>
            <button
              id="salahGenderFemaleBtn"
              type="button"
              onClick={() => handleGenderChange('female')}
              className={
                isFemale
                  ? 'btn-bubble px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold accent-bg text-slate-950 shadow-md flex items-center gap-1.5 transition'
                  : 'btn-bubble px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-300 hover:text-white flex items-center gap-1.5 transition'
              }
            >
              <span>🧕</span>
              <span>{isEn ? 'Female (মহিলা)' : 'মহিলা (Female)'}</span>
            </button>
          </div>
        </div>

        {/* Dynamic Gender Mode Summary Banner */}
        <div
          id="salahGenderBanner"
          className="mt-4 p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 text-xs sm:text-sm text-sky-100"
        >
          {isEn ? (
            isFemale ? (
              <>
                🧕 <strong>Special Guidelines for Women’s Salah:</strong>{' '}
                Modesty and keeping the body compact are emphasized in women’s
                prayer postures. Follow the illustrated steps below.
              </>
            ) : (
              <>
                🧔 <strong>Special Guidelines for Men’s Salah:</strong> In men’s
                prayer, hands and limbs are kept open and firm according to the
                Sunnah. Follow the illustrated steps below.
              </>
            )
          ) : isFemale ? (
            <>
              🧕 <strong>মহিলাদের নামাজের বিশেষ নিয়ম:</strong> মহিলাদের
              নামাজে পর্দা ও শরীর জড়সড় রাখার প্রতি বিশেষ গুরুত্ব দেওয়া হয়েছে।
              নিচে প্রতিটি রুকনের চিত্রসহ সঠিক নিয়ম দেওয়া হলো।
            </>
          ) : (
            <>
              🧔 <strong>পুরুষদের নামাজের বিশেষ নিয়ম:</strong> পুরুষদের নামাজে
              সুন্নাহ অনুযায়ী হাত ও অঙ্গপ্রত্যঙ্গ প্রশস্ত ও সুদৃঢ়ভাবে রাখার নিয়ম
              নিচে চিত্রসহ দেওয়া হলো।
            </>
          )}
        </div>
      </div>

      {/* Step-by-Step Posture Cards */}
      <div
        id="salahPostureCardsContainer"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {steps.map((item) => {
          const imgSrc = getSalahPostureImagePath(gender, item.key);
          const isImgBroken = Boolean(failedImages[imgSrc]);
          return (
            <div
              key={`${gender}-${item.key}`}
              className="gradient-border-card p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text inline-block">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                {!isImgBroken ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imgSrc}
                    alt={item.title}
                    loading="lazy"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [imgSrc]: true }))
                    }
                    className="w-full max-h-[190px] object-cover rounded-xl block brightness-90 mb-3"
                  />
                ) : (
                  <div className="w-full h-32 rounded-xl bg-sky-500/10 border border-sky-400/25 flex items-center justify-center text-sky-300 text-xs font-semibold mb-3">
                    🕌 {item.title}
                  </div>
                )}
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Wudu, Rak'ah & Essential Recitations Reference */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="gradient-border-card p-5 space-y-3">
          {isEn ? (
            <>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text">
                💧 Step-by-Step Wudu (Ablution)
              </span>
              <h3 className="text-lg font-bold text-white">
                4 Obligatory (Fard) Acts &amp; Sunnah Order
              </h3>
              <ul className="text-xs sm:text-sm text-slate-300 space-y-1.5 list-disc pl-5">
                <li>
                  Say Bismillah, wash both hands up to the wrists 3 times, rinse
                  the mouth 3 times (using Miswak if available), and sniff water
                  into the nostrils 3 times.
                </li>
                <li>
                  <strong>1st Fard:</strong> Wash the entire face 3 times from
                  the hairline to the bottom of the chin and from earlobe to
                  earlobe.
                </li>
                <li>
                  <strong>2nd Fard:</strong> Wash both arms including the elbows
                  3 times (right arm first, then left arm).
                </li>
                <li>
                  <strong>3rd Fard:</strong> Wipe (Masah) at least one-fourth
                  (or the whole) of the head once with wet hands.
                </li>
                <li>
                  <strong>4th Fard:</strong> Wash both feet thoroughly including
                  the ankles 3 times.
                </li>
              </ul>
            </>
          ) : (
            <>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text">
                💧 ওজু করার ধারাবাহিক নিয়ম
              </span>
              <h3 className="text-lg font-bold text-white">
                ওজুর ৪টি ফরজ ও সুন্নত ক্রম
              </h3>
              <ul className="text-xs sm:text-sm text-slate-300 space-y-1.5 list-disc pl-5">
                <li>
                  বিসমিল্লাহ বলে দুই হাতের কবজি পর্যন্ত ৩ বার ধোয়া এবং মিসওয়াকসহ ৩
                  বার কুলি করা ও নাকে পানি দেওয়া।
                </li>
                <li>
                  <strong>১ম ফরজ:</strong> কপালের চুলের গোড়া থেকে থুতনির নিচ
                  পর্যন্ত এবং এক কানের লতি থেকে অন্য কানের লতি পর্যন্ত সমস্ত
                  মুখমণ্ডল ৩ বার ধোয়া।
                </li>
                <li>
                  <strong>২য় ফরজ:</strong> উভয় হাত কনুইসহ ৩ বার ধোয়া (প্রথমে ডান
                  হাত, পরে বাম হাত)।
                </li>
                <li>
                  <strong>৩য় ফরজ:</strong> মাথার অন্তত এক-চতুর্থাংশ (বা সম্পূর্ণ
                  মাথা) একবার মাসেহ করা।
                </li>
                <li>
                  <strong>৪র্থ ফরজ:</strong> উভয় পা টাখনুসহ ৩ বার ভালোভাবে ধোয়া।
                </li>
              </ul>
            </>
          )}
        </div>

        <div className="gradient-border-card p-5 space-y-3">
          {isEn ? (
            <>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text">
                🕌 5 Daily Prayers &amp; Jummah Rak&apos;ahs
              </span>
              <h3 className="text-lg font-bold text-white">
                Daily Salah &amp; Friday Jummah Structure
              </h3>
              <ul className="text-xs sm:text-sm text-slate-300 space-y-1.5 list-disc pl-5">
                <li>
                  <strong>Fajr:</strong> 2 Sunnah + 2 Fard (4 Rak&apos;ahs
                  total).
                </li>
                <li>
                  <strong>Dhuhr:</strong> 4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl
                  (12 Rak&apos;ahs total).
                </li>
                <li>
                  <strong>Jummah (Friday):</strong> 4 Qablal Jummah + 2 Fard
                  (with Khutbah) + 4 Ba&apos;dal Jummah.{' '}
                  <em>
                    (Note: If Jummah is missed, 4 Rak&apos;ahs of Dhuhr must be
                    prayed as Qada)
                  </em>
                  .
                </li>
                <li>
                  <strong>Asr:</strong> 4 Sunnah (Ghayr Mu&apos;akkadah) + 4
                  Fard.
                </li>
                <li>
                  <strong>Maghrib:</strong> 3 Fard + 2 Sunnah + 2 Nafl.
                </li>
                <li>
                  <strong>Isha:</strong> 4 Sunnah + 4 Fard + 2 Sunnah + 3 Witr
                  Wajib.
                </li>
              </ul>
            </>
          ) : (
            <>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text">
                🕌 পাঁচ ওয়াক্ত ও জুমার রাকাত পরিচিতি
              </span>
              <h3 className="text-lg font-bold text-white">
                দৈনিক নামাজ ও জুমার নিয়ম
              </h3>
              <ul className="text-xs sm:text-sm text-slate-300 space-y-1.5 list-disc pl-5">
                <li>
                  <strong>ফজর:</strong> ২ রাকাত সুন্নত + ২ রাকাত ফরজ (মোট ৪
                  রাকাত)।
                </li>
                <li>
                  <strong>জোহর:</strong> ৪ রাকাত সুন্নত + ৪ রাকাত ফরজ + ২ রাকাত
                  সুন্নত + ২ রাকাত নফল (মোট ১২ রাকাত)।
                </li>
                <li>
                  <strong>জুমা (শুক্রবার):</strong> ৪ রাকাত কাবলাল জুমা + ২ রাকাত
                  ফরজ (খুতবাসহ) + ৪ রাকাত বাদাল জুমা।{' '}
                  <em>
                    (বিঃদ্রঃ জুমা ছুটে গেলে কাজা হিসেবে ৪ রাকাত জোহর আদায় করতে হয়)
                  </em>
                  ।
                </li>
                <li>
                  <strong>আসর:</strong> ৪ রাকাত সুন্নত (গায়রে মুয়াক্কাদাহ) + ৪
                  রাকাত ফরজ।
                </li>
                <li>
                  <strong>মাগরিব:</strong> ৩ রাকাত ফরজ + ২ রাকাত সুন্নত + ২ রাকাত
                  নফল।
                </li>
                <li>
                  <strong>এশা:</strong> ৪ রাকাত সুন্নত + ৪ রাকাত ফরজ + ২ রাকাত
                  সুন্নত + ৩ রাকাত বিতর ওয়াজিব।
                </li>
              </ul>
            </>
          )}
        </div>
      </div>

      {/* Core Salah Recitations & Duas */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-lg sm:text-xl font-bold text-white">
          {isEn
            ? '📖 Essential Salah Tasbih & Recitations'
            : '📖 নামাজের প্রয়োজনীয় তাসবিহ ও দোয়াসমূহ'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="font-bold text-sky-300 block">
              {isEn
                ? '1. Sana (After Takbir Tahrimah)'
                : '১. সানা (তাকবিরে তাহরিমার পর)'}
            </span>
            <p
              className="font-arabic text-xl text-white text-right leading-loose"
              dir="rtl"
            >
              سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ
              وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ
            </p>
            <p className="text-slate-300">
              {isEn ? (
                <>
                  <strong>Pronunciation:</strong> Subhanakallahumma wa bihamdika
                  wa tabarakasmuka wa ta&apos;ala jadduka wa la ilaha ghayruk.
                </>
              ) : (
                <>
                  <strong>উচ্চারণ:</strong> সুবহানাকাল্লাহুম্মা ওয়া বিহামদিকা
                  ওয়া তাবারাকাসমুকা ওয়া তাআলা জাদ্দুকা ওয়া লা ইলাহা গাইরুক।
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="font-bold text-sky-300 block">
              {isEn
                ? '2. Ruku & Sajdah Tasbih'
                : '২. রুকু ও সিজদার তাসবিহ'}
            </span>
            <p
              className="font-arabic text-xl text-white text-right leading-loose"
              dir="rtl"
            >
              سُبْحَانَ رَبِّيَ الْعَظِيمِ • سُبْحَانَ رَبِّيَ الْأَعْلَى
            </p>
            <p className="text-slate-300">
              {isEn ? (
                <>
                  <strong>Ruku:</strong> Subhana Rabbiyal &apos;Adheem (3x) •{' '}
                  <strong>Sajdah:</strong> Subhana Rabbiyal A&apos;la (3x).
                </>
              ) : (
                <>
                  <strong>রুকু:</strong> সুবহানা রাব্বিয়াল আযীম (৩ বার) •{' '}
                  <strong>সিজদা:</strong> সুবহানা রাব্বিয়াল আ’লা (৩ বার)।
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="font-bold text-sky-300 block">
              {isEn
                ? '3. Tashahhud (At-Tahiyyat)'
                : '৩. তাশাহহুদ (আত্তাহিয়্যাতু)'}
            </span>
            <p
              className="font-arabic text-xl text-white text-right leading-loose"
              dir="rtl"
            >
              التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ
              عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ،
              السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ،
              أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ
              مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ
            </p>
            <p className="text-slate-300">
              {isEn ? (
                <>
                  <strong>Meaning:</strong> All verbal, physical, and financial
                  worship belongs to Allah. Peace be upon you, O Prophet, and
                  the mercy and blessings of Allah...
                </>
              ) : (
                <>
                  <strong>অর্থ:</strong> সকল মৌখিক, শারীরিক ও আর্থিক ইবাদত
                  আল্লাহর জন্য। হে নবী! আপনার ওপর শান্তি ও আল্লাহর রহমত বর্ষিত
                  হোক...
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
            <span className="font-bold text-sky-300 block">
              {isEn
                ? '4. Durood Ibrahim & Dua Masura'
                : '৪. দরুদ ইব্রাহিম ও দোয়া মাসুরা'}
            </span>
            <p
              className="font-arabic text-xl text-white text-right leading-loose"
              dir="rtl"
            >
              اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا
              صَلَّيْتَ عَلَى إِبْرَاهِيمَ...
            </p>
            <p className="text-slate-300">
              {isEn
                ? 'In the final sitting, recite Durood Ibrahim and Dua Masura after At-Tahiyyat, then conclude Salah by turning the head right and left with Salam.'
                : 'শেষ বৈঠকে আত্তাহিয়্যাতুর পর দরুদ শরিফ ও দোয়া মাসুরা পড়ে ডানে ও বামে সালাম ফিরিয়ে নামাজ শেষ করতে হয়।'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
