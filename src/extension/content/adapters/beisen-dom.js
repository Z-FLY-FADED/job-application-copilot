// Beisen repeats IDs across records; querySelector('#id') cannot establish ownership.
export const beisenSections = {
  Education: '教育经历', Awards: '获奖情况', Experience: '工作经验',
  PracticeExp: '实习经历', Project: '项目经历'
};
export function beisenRecord(el) {
  const root=el.closest('.form_container[id^="RecruitmentPortal."]');
  return root && beisenSections[root.id.slice('RecruitmentPortal.'.length)] ? root : null;
}
