import type { MessageBundle } from 'a-common-lib';

/** This app's own texts (the shared library only holds texts every app needs). */
export const APP_MESSAGES: MessageBundle = {
  'service.study-room.name': { en: 'Study Room', bn: 'পড়ার ঘর', hi: 'अध्ययन कक्ष' },
  'study.allSubjects': { en: 'All subjects', bn: 'সব বিষয়', hi: 'सभी विषय' },
  'study.class': { en: 'Class', bn: 'শ্রেণি', hi: 'कक्षा' },
  'study.loadError': { en: 'Could not load this page. Check the connection and try again.', bn: 'পাতাটি খোলা গেল না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।', hi: 'यह पेज नहीं खुल सका। इंटरनेट कनेक्शन देखकर फिर से कोशिश करें।' },
  'study.noChapters': { en: 'No chapters yet.', bn: 'এখনও কোনো অধ্যায় নেই।', hi: 'अभी कोई अध्याय नहीं है।' },
  'study.chapterComingSoon': { en: 'This chapter is coming soon.', bn: 'এই অধ্যায়টি শীঘ্রই আসছে।', hi: 'यह अध्याय जल्द आ रहा है।' },
  'study.contents': { en: 'Contents', bn: 'সূচিপত্র', hi: 'विषय-सूची' },
  'study.chapters': { en: 'Chapters', bn: 'অধ্যায়', hi: 'अध्याय' },
  'study.resizeChapters': { en: 'Resize the chapter list', bn: 'অধ্যায়ের তালিকার মাপ বদলান', hi: 'अध्याय सूची का आकार बदलें' },
  'subject.physics': { en: 'Physics', bn: 'পদার্থবিদ্যা', hi: 'भौतिकी' },
  'subject.chemistry': { en: 'Chemistry', bn: 'রসায়ন', hi: 'रसायन विज्ञान' },
  'subject.math': { en: 'Math', bn: 'গণিত', hi: 'गणित' },
  'subject.biology': { en: 'Biology', bn: 'জীববিদ্যা', hi: 'जीव विज्ञान' },
};
