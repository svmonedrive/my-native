import type { MessageBundle } from 'a-common-lib';

/** This app's own texts (the shared library only holds texts every app needs). */
export const APP_MESSAGES: MessageBundle = {
  'service.study-room.name': { en: 'Study Room', bn: 'পড়ার ঘর', hi: 'अध्ययन कक्ष' },
  'study.allSubjects': { en: 'All subjects', bn: 'সব বিষয়', hi: 'सभी विषय' },
  'study.class': { en: 'Class', bn: 'শ্রেণি', hi: 'कक्षा' },
  'study.chapters': { en: 'Chapters', bn: 'অধ্যায়', hi: 'अध्याय' },
  'study.resizeChapters': { en: 'Resize the chapter list', bn: 'অধ্যায়ের তালিকার মাপ বদলান', hi: 'अध्याय सूची का आकार बदलें' },
  'subject.physics': { en: 'Physics', bn: 'পদার্থবিদ্যা', hi: 'भौतिकी' },
  'subject.chemistry': { en: 'Chemistry', bn: 'রসায়ন', hi: 'रसायन विज्ञान' },
  'subject.math': { en: 'Math', bn: 'গণিত', hi: 'गणित' },
  'subject.biology': { en: 'Biology', bn: 'জীববিদ্যা', hi: 'जीव विज्ञान' },
};
