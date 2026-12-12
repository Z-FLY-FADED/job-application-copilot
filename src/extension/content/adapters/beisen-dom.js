// Beisen repeats IDs across records; querySelector('#id') cannot establish ownership.
export const beisenSections = {
  Education: '教育经历', Awards: '获奖情况', Experience: '工作经验',
  PracticeExp: '实习经历', Project: '项目经历'
};
export function beisenRecord(el) {
  const root=el.closest('.form_container[id^="RecruitmentPortal."]');
  return root && beisenSections[root.id.slice('RecruitmentPortal.'.length)] ? root : null;
}

const phoenixRecord='.ux-standard-form > .form[id*="_Recruitment_"]';
const phoenixSections={
  投递意向:{},
  个人信息:{},
  教育经历:{key:'education',anchor:['学校名称','school']},
  实习经历:{key:'internships',category:'internship',anchor:['单位名称','company']},
  工作经历:{key:'employment',category:'employment',anchor:['单位名称','company']},
  工作经验:{key:'employment',category:'employment',anchor:['单位名称','company']},
  在校职务:{key:'campusRoles',anchor:['职务名称','name']},
  在校实践:{key:'campusPractices',anchor:['实践名称','name']},
  获奖情况:{key:'awards',anchor:['获奖项','name']},
  语言能力:{key:'languages',anchor:['语言类型','name']},
  项目经历:{key:'projects',anchor:['项目名称','name']},
  附加信息:{},
  简历附件:{}
};

export function beisenManaged(el){
  return beisenRecord(el)||el.getRootNode()===document&&(el.closest(phoenixRecord)||
    (el.closest('.common-unmodeled-layer__layerContent')&&document.querySelector(phoenixRecord)));
}

export function beisenPhoenixSections(root=document){
  if(!root.querySelector(phoenixRecord))return [];
  const sections=[];
  for(const heading of root.querySelectorAll('[id]')){
    if(heading.childElementCount)continue;
    const title=heading.textContent.trim(),spec=Object.hasOwn(phoenixSections,title)?phoenixSections[title]:null;
    const body=heading.nextElementSibling;
    if(!spec||!body)continue;
    const records=[...body.querySelectorAll(phoenixRecord)];
    const buttons=[...body.querySelectorAll('[id$="_addButton"]')].filter(el=>el.textContent.replace(/\s+/g,'')==='添加'+title);
    if(records.length||buttons.length)sections.push({...spec,title,parts:[body],phoenix:true,records,buttons});
  }
  return sections;
}
