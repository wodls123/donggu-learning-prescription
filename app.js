let allCourses = [];
const $ = (id) => document.getElementById(id);
const fields = ["targetFilter","placeFilter","feeFilter","statusFilter"];
const normalize = (s) => (s || "").toString().toLowerCase().replace(/\s+/g,"").replace(/[()[\]{}<>·,./_-]/g,"");
const tokens = (s) => normalize(s).match(/[가-힣a-z0-9]+/g) || [];
const stopWords = new Set(["강좌","수업","교육","배우고","싶어요","싶은","추천","찾아줘","찾아주세요","해주세요","관련","있는","좋은","강의","프로그램","동구","대전"]);
function searchable(c){ return [c["교육명/장소"],c["교육장소"],c["대상"],c["신청/교육기간"],c["수강료"],c["상태"]].join(" "); }
function scoreCourse(c, query){
  const q = tokens(query).filter(t => !stopWords.has(t));
  if(!q.length) return 0;
  const name = normalize(c["교육명/장소"]), place = normalize(c["교육장소"]), target = normalize(c["대상"]), all = normalize(searchable(c));
  let score = 0;
  q.forEach(t=>{
    if(name.includes(t)) score += 7;
    else if(place.includes(t)) score += 4;
    else if(target.includes(t)) score += 4;
    else if(all.includes(t)) score += 2;
    // Common intent/topic synonyms for more forgiving natural-language searches.
    const groups = [
      ["컴퓨터","스마트폰","디지털","정보화","인터넷","한글"],
      ["그림","드로잉","미술","색칠","일러스트"],
      ["만들기","공예","손글씨","진","이모티콘","수선"],
      ["부모","양육","자녀","느린학습자","상담"],
      ["운동","건강","체육","요가","걷기"],
      ["요리","음식","베이킹","제과","제빵"],
      ["음악","노래","악기","합창"]
    ];
    for(const group of groups){
      if(group.includes(t) && group.some(g=>all.includes(g))) score += 2;
    }
  });
  return score;
}
function statusClass(s){return s==="교육종료"?"end":(s==="모집중"?"live":"");}
function esc(s){return (s||"").toString().replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function populatePlaces(){
  const places=[...new Set(allCourses.map(c=>c["교육장소"]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
  places.forEach(p=>{const o=document.createElement("option");o.value=p;o.textContent=p;$("placeFilter").appendChild(o);});
}
function getFiltered(){
  const q=$("query").value.trim(), target=$("targetFilter").value, place=$("placeFilter").value, fee=$("feeFilter").value, status=$("statusFilter").value;
  let list=allCourses.map((c,i)=>({...c,_i:i,_score:scoreCourse(c,q)}));
  if(q) list=list.filter(c=>c._score>0).sort((a,b)=>b._score-a._score);
  if(target) list=list.filter(c=>(c["대상"]||"").includes(target));
  if(place) list=list.filter(c=>c["교육장소"]===place);
  if(fee==="무료") list=list.filter(c=>(c["수강료"]||"").includes("무료"));
  if(fee==="유료") list=list.filter(c=>c["수강료"]&&!c["수강료"].includes("무료"));
  if(status) list=list.filter(c=>(c["상태"]||"").includes(status));
  return list;
}
function render(){
  const list=getFiltered(), q=$("query").value.trim();
  $("resultCount").textContent=`총 ${list.length}개 강좌`;
  $("resultTitle").textContent=q?"검색 결과":"나에게 맞는 강좌";
  $("activeSummary").innerHTML=[q?`검색어: ${esc(q)}`:"",...fields.map(id=>$(id).value?`${$(id).previousElementSibling?.textContent||""} ${esc($(id).selectedOptions[0].textContent)}`:"")].filter(Boolean).map(x=>`<span class="active-chip">${x}</span>`).join("");
  $("results").innerHTML=list.map(c=>{
    const status=c["상태"]||"상태 정보 없음";
    return `<article class="course-card">
      <div class="card-top"><span class="status ${statusClass(status)}">${esc(status)}</span><span class="fee">${esc(c["수강료"]||"수강료 정보 없음")}</span></div>
      <h3>${esc(c["교육명/장소"]||"강좌명 정보 없음")}</h3>
      <dl class="meta">
        <dt>교육기관</dt><dd>${esc(c["교육장소"]||"정보 없음")}</dd>
        <dt>교육장소</dt><dd>${esc(c["대상"]||"대상 정보 미기재")}</dd>
        <dt>기간</dt><dd>${esc(c["신청/교육기간"]||"기간 정보 없음").replace(/\s+/g," ")}</dd>
        <dt>정원</dt><dd>${esc(c["정원"]||"정보 없음")}</dd>
      </dl>
      <div class="card-bottom"><span>제공 자료 기준 정보</span><span>강좌 ${c._i+1}</span></div>
    </article>`;
  }).join("");
  $("empty").hidden=list.length!==0;
  $("results").hidden=list.length===0;
}
function reset(){ $("query").value="";fields.forEach(id=>$(id).value="");render(); }
$("searchBtn").addEventListener("click",render);
$("query").addEventListener("keydown",e=>{if(e.key==="Enter")render();});
fields.forEach(id=>$(id).addEventListener("change",render));
$("resetBtn").addEventListener("click",reset);
$("emptyReset").addEventListener("click",reset);
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{$("query").value=b.dataset.query;render();}));
fetch("data/courses.json").then(r=>{if(!r.ok)throw new Error("데이터 파일을 불러오지 못했습니다.");return r.json();}).then(data=>{allCourses=data;populatePlaces();render();}).catch(err=>{$("resultCount").textContent="데이터를 불러오지 못했습니다."; $("results").innerHTML=`<p>${esc(err.message)} 같은 폴더에 data/courses.json 파일이 있는지 확인해 주세요.</p>`;});
