const products = [
  {name:"Ψωμί",price:3,emoji:"🍞"},
  {name:"Γάλα",price:1,emoji:"🥛"},
  {name:"Χυμός",price:6,emoji:"🧃"},
  {name:"Μακαρόνια",price:2,emoji:"🍝"},
  {name:"Τυρί",price:8,emoji:"🧀"},
  {name:"Δημητριακά",price:4,emoji:"🥣"},
  {name:"Μπισκότα",price:9,emoji:"🍪"},
  {name:"Καφές",price:5,emoji:"☕"},
  {name:"Μέλι",price:10,emoji:"🍯"},
  {name:"Ελαιόλαδο",price:7,emoji:"🫒"}
];
const denominations = [1,2,5,10,20,50];
let basket = {};
let basketHistory = [];
let paymentHistory = [];
let changeHistory = [];
let selectedOperation = null;
let changeOperation = null;
let paymentCounts = {};
let changeCounts = {};
let total = 0;
let paid = 0;
let change = 0;
let productLevel = 4;
const enabledProducts = new Set(products.map(product=>product.name));
const hintState={total:0,change:0};

const $ = id => document.getElementById(id);
const euro = n => `${n} €`;
function basketTotal(){return products.reduce((sum,p)=>sum+(basket[p.name]||0)*p.price,0)}
function renderProducts(){
  const visibleProducts=products.filter(product=>enabledProducts.has(product.name)).slice(0,productLevel);
  $("products").innerHTML = visibleProducts.map(p=>`
    <article class="product">
      <div class="product-emoji">${p.emoji}</div>
      <div class="product-info"><div class="product-name">${p.name}</div><div class="price">${euro(p.price)}</div></div>
      <button class="add-btn" data-add="${p.name}">＋ Προσθήκη</button>
    </article>`).join("");
  document.querySelectorAll("[data-add]").forEach(btn=>btn.addEventListener("click",()=>addProduct(btn.dataset.add)));
}
function addProduct(name){basket[name]=(basket[name]||0)+1;basketHistory.push({name,delta:1});renderBasket()}
function undoProduct(){
  const action=basketHistory.pop();
  if(!action)return;
  basket[action.name]=(basket[action.name]||0)-action.delta;
  if(basket[action.name]<=0)delete basket[action.name];
  renderBasket();
}
function renderBasket(){
  const chosen=products.filter(p=>basket[p.name]);
  $("itemCount").textContent=`${Object.values(basket).reduce((a,b)=>a+b,0)} τεμάχια`;
  $("basketItems").innerHTML=chosen.length?chosen.map(p=>`
    <div class="basket-line">
      <div><span>${p.name} · ${basket[p.name]} ${basket[p.name]===1?"τεμάχιο":"τεμάχια"}</span><strong>${euro(p.price*basket[p.name])}</strong></div>
      <div class="basket-controls">
        <button type="button" data-quantity="${p.name}" data-change="-1" aria-label="Μείωση ποσότητας ${p.name}">−</button>
        <span aria-label="Ποσότητα">${basket[p.name]}</span>
        <button type="button" data-quantity="${p.name}" data-change="1" aria-label="Αύξηση ποσότητας ${p.name}">＋</button>
        <button type="button" class="basket-remove" data-remove="${p.name}" aria-label="Αφαίρεση ${p.name}">Αφαίρεση</button>
      </div>
    </div>`).join(""):'<p class="muted">Δεν έχεις προσθέσει προϊόντα.</p>';
  $("basketItems").querySelectorAll("[data-quantity]").forEach(btn=>btn.addEventListener("click",()=>{
    const name=btn.dataset.quantity;
    const delta=Number(btn.dataset.change);
    basket[name]+=delta;
    if(basket[name]<=0) delete basket[name];
    basketHistory.push({name,delta});
    renderBasket();
  }));
  $("basketItems").querySelectorAll("[data-remove]").forEach(btn=>btn.addEventListener("click",()=>{delete basket[btn.dataset.remove];basketHistory=basketHistory.filter(action=>action.name!==btn.dataset.remove);renderBasket()}));
  $("productLevel").disabled=chosen.length>0;
  syncCaregiverControls();
  $("toCalculation").disabled=!chosen.length;
  $("undoProduct").disabled=basketHistory.length===0;
}
function renderCalculationBasket(){
  $("calculationBasket").innerHTML=products.filter(p=>basket[p.name]).map(p=>`
    <div class="basket-line"><span>${p.name} · ${basket[p.name]} ${basket[p.name]===1?"τεμάχιο":"τεμάχια"}</span><strong>${euro(p.price*basket[p.name])}</strong></div>`).join("");
}
function showStage(name){
  ["shopStage","calculationStage","paymentStage","changeStage","successStage"].forEach(id=>$(id).classList.add("hidden"));
  $(name).classList.remove("hidden");
  const number={shopStage:1,calculationStage:2,paymentStage:3,changeStage:4,successStage:4}[name];
  const instructions={shopStage:"Βήμα 1 από 4. Διάλεξε προϊόντα και πρόσθεσέ τα στο καλάθι.",calculationStage:"Βήμα 2 από 4. Πρόσθεσε τις τιμές για να βρεις το κόστος.",paymentStage:"Βήμα 3 από 4. Διάλεξε χρήματα ίσα με τον στόχο πληρωμής.",changeStage:"Βήμα 4 από 4. Βρες τα ρέστα και σχημάτισέ τα με χρήματα.",successStage:"Η αγορά ολοκληρώθηκε. Μπράβο για την προσπάθειά σου!"};
  $("currentInstruction").textContent=instructions[name];
  document.querySelectorAll(".step").forEach(s=>{
    const active=Number(s.dataset.step)===number;
    s.classList.toggle("active",Number(s.dataset.step)<=number);
    if(active)s.setAttribute("aria-current","step");else s.removeAttribute("aria-current");
  });
  window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  const heading=$(name).querySelector("h2");
  if(heading){heading.setAttribute("tabindex","-1");heading.focus({preventScroll:true})}
}
function chooseOperation(buttons,op){buttons.forEach(b=>{const selected=b.dataset.operation===op;b.classList.toggle("selected",selected);b.setAttribute("aria-pressed",String(selected))})}
function renderTotalEquation(){
  const equation=$("totalEquation");
  let inputIndex=0;
  equation.innerHTML=products.flatMap(product=>Array(basket[product.name]||0).fill(product)).map((product,index)=>{
    const term=`<input class="equation-input total-term-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Τιμή για ${product.name}, τεμάχιο ${index+1}" placeholder="?">`;
    inputIndex++;
    return `${index?'<span class="equation-symbol" aria-hidden="true">+</span>':''}${term}`;
  }).join("")+`<span class="equation-symbol" aria-hidden="true">=</span><input id="totalAnswer" class="equation-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Συνολικό κόστος σε ευρώ" placeholder="?">`;
  equation.classList.remove("hidden");
  equation.querySelectorAll("input").forEach(input=>input.addEventListener("input",()=>$("continueToPayment").classList.add("hidden")));
}
function renderChangeEquation(){
  const equation=$("changeEquation");
  equation.innerHTML=`<input id="changePaidInput" class="equation-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Ποσό που πλήρωσες σε ευρώ" placeholder="?"><span class="equation-symbol" aria-hidden="true">−</span><input id="changeCostInput" class="equation-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Κόστος αγοράς σε ευρώ" placeholder="?"><span class="equation-symbol" aria-hidden="true">=</span><input id="changeAnswer" class="equation-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Ρέστα σε ευρώ" placeholder="?">`;
  equation.classList.remove("hidden");
  equation.querySelectorAll("input").forEach(input=>input.addEventListener("input",()=>{$("makeChangePanel").classList.add("hidden");$("continueToSuccess").classList.add("hidden")}));
}
document.querySelectorAll(".operation[data-operation]").forEach(btn=>{
  if(btn.classList.contains("change-operation")) return;
  btn.addEventListener("click",()=>{
    selectedOperation=btn.dataset.operation;
    chooseOperation([...document.querySelectorAll("#calculationStage .operation")],selectedOperation);
    $("continueToPayment").classList.add("hidden");
    if(selectedOperation==="add")resetHint("total");else showHintButton("total");
    if(selectedOperation==="add") renderTotalEquation();
    else {
      $("totalEquation").innerHTML="";
      $("totalEquation").classList.add("hidden");
    }
    feedback("totalFeedback",selectedOperation==="add"?"Σωστά. Τώρα πρόσθεσε τις τιμές και γράψε το συνολικό κόστος.":"Δοκίμασε ξανά. Για να βρεις το συνολικό κόστος, πρόσθεσε τις τιμές.",selectedOperation==="add");
  });
});
document.querySelectorAll(".change-operation").forEach(btn=>btn.addEventListener("click",()=>{
  changeOperation=btn.dataset.operation;
  chooseOperation([...document.querySelectorAll(".change-operation")],changeOperation);
  if(changeOperation==="subtract")resetHint("change");else showHintButton("change");
  $("makeChangePanel").classList.add("hidden");
  $("continueToSuccess").classList.add("hidden");
  if(changeOperation==="subtract") renderChangeEquation();
  else {$("changeEquation").innerHTML="";$("changeEquation").classList.add("hidden")}
  feedback("changeFeedback",changeOperation==="subtract"?"Σωστά. Αφαίρεσε το κόστος από τα χρήματα που πλήρωσες.":"Δοκίμασε ξανά. Για να βρεις τα ρέστα, αφαίρεσε το κόστος από τα χρήματα που πλήρωσες.",changeOperation==="subtract");
}));
$("productLevel").addEventListener("change",()=>{productLevel=Number($("productLevel").value);renderProducts()});
function renderCaregiverProducts(){
  $("caregiverProducts").innerHTML=products.map((product,index)=>`<label class="caregiver-product"><input type="checkbox" data-product-enabled="${index}" data-config ${enabledProducts.has(product.name)?"checked":""}><span>${product.emoji} ${product.name}</span><input type="number" min="1" step="1" value="${product.price}" aria-label="Τιμή για ${product.name} σε ευρώ" data-product-price="${index}" data-config></label>`).join("");
  $("caregiverProducts").querySelectorAll("[data-product-enabled]").forEach(input=>input.addEventListener("change",()=>{
    const product=products[Number(input.dataset.productEnabled)];
    if(input.checked)enabledProducts.add(product.name);else enabledProducts.delete(product.name);
    renderProducts();
  }));
  $("caregiverProducts").querySelectorAll("[data-product-price]").forEach(input=>input.addEventListener("change",()=>{
    const price=Number(input.value);
    if(!Number.isInteger(price)||price<1){input.value=products[Number(input.dataset.productPrice)].price;return}
    products[Number(input.dataset.productPrice)].price=price;
    renderProducts();
  }));
}
function syncCaregiverControls(){
  const locked=Object.keys(basket).length>0;
  document.querySelectorAll("[data-config]").forEach(control=>control.disabled=locked);
}
$("toCalculation").addEventListener("click",()=>{
  total=basketTotal();selectedOperation=null;$("totalEquation").innerHTML="";$("totalEquation").classList.add("hidden");$("totalFeedback").textContent="";$("continueToPayment").classList.add("hidden");resetHint("total");
  chooseOperation([...document.querySelectorAll("#calculationStage .operation")],null);
  renderCalculationBasket();showStage("calculationStage");
});
$("checkTotal").addEventListener("click",()=>{
  if(!selectedOperation){feedback("totalFeedback","Πρώτα διάλεξε ποια πράξη χρειάζεται.",false);return}
  if(selectedOperation!=="add"){showHintButton("total");feedback("totalFeedback","Σκέψου ξανά: θέλουμε να βρούμε πόσο κοστίζουν όλα μαζί.",false);return}
  const termFields=[...document.querySelectorAll(".total-term-input")];
  const enteredPrices=termFields.map(field=>Number(field.value));
  const answerField=$("totalAnswer");
  const answer=Number(answerField.value);
  if(termFields.some(field=>field.value===""||!Number.isInteger(Number(field.value)))||answerField.value===""||!Number.isInteger(answer)){
    feedback("totalFeedback","Συμπλήρωσε όλες τις τιμές και το συνολικό κόστος με ολόκληρα ποσά σε ευρώ.",false);
    return;
  }
  const expectedPrices=products.flatMap(product=>Array(basket[product.name]||0).fill(product.price));
  if(enteredPrices.some((price,index)=>price!==expectedPrices[index])){
    showHintButton("total");
    feedback("totalFeedback","Έλεγξε τις τιμές που έγραψες. Βρες κάθε τιμή δίπλα στο προϊόν στο καλάθι.",false);
    return;
  }
  if(answer!==total){showHintButton("total");feedback("totalFeedback","Οι τιμές είναι σωστές, αλλά το συνολικό κόστος δεν είναι ακόμη σωστό. Πρόσθεσε τα ποσά και ξαναδοκίμασε.",false);return}
  resetHint("total");
  feedback("totalFeedback","Σωστά! Υπολόγισες το συνολικό κόστος.",true);
  $("continueToPayment").classList.remove("hidden");
});
$("continueToPayment").addEventListener("click",()=>{
  paymentCounts={};paymentHistory=[];$("undoPaymentMoney").disabled=true;renderMoney("paymentMoney",paymentCounts,"paidAmount");$("receiptTotal").textContent=euro(total);$("paymentTarget").textContent=euro(total+Number($("paymentExtra").value));$("paymentFeedback").textContent="";showStage("paymentStage");
});
$("backToShop").addEventListener("click",()=>showStage("shopStage"));
$("backToCalculation").addEventListener("click",()=>showStage("calculationStage"));
$("backToPayment").addEventListener("click",()=>showStage("paymentStage"));
function feedback(id,msg,good){$(id).textContent=msg;$(id).className="feedback "+(good?"good":"bad")}
const hintContent={
  total:["Κοίτα τις τιμές που φαίνονται δίπλα στα προϊόντα του καλαθιού.","Πρόσθεσε την τιμή κάθε τεμαχίου. Αν έχεις πάνω από ένα ίδιο προϊόν, μέτρησε την τιμή του τόσες φορές."],
  change:["Κοίτα τα ποσά «Πλήρωσες» και «Κόστος αγοράς».","Ξεκίνα από τα χρήματα που πλήρωσες και αφαίρεσε το κόστος της αγοράς."]
};
function showHintButton(kind){$(kind+"HintButton").classList.remove("hidden")}
function resetHint(kind){hintState[kind]=0;$(kind+"HintButton").classList.add("hidden");$(kind+"HintButton").disabled=false;$(kind+"Hint").classList.add("hidden");$(kind+"Hint").textContent=""}
function showNextHint(kind){
  const hints=hintContent[kind];
  const index=Math.min(hintState[kind],hints.length-1);
  $(kind+"Hint").textContent=hints[index];
  $(kind+"Hint").classList.remove("hidden");
  hintState[kind]++;
  if(hintState[kind]>=hints.length)$(kind+"HintButton").disabled=true;
}
$("totalHintButton").addEventListener("click",()=>showNextHint("total"));
$("changeHintButton").addEventListener("click",()=>showNextHint("change"));
$("largeTextToggle").addEventListener("change",event=>document.body.classList.toggle("large-text",event.target.checked));
$("highContrastToggle").addEventListener("change",event=>document.body.classList.toggle("high-contrast",event.target.checked));
$("simpleViewToggle").addEventListener("change",event=>{
  document.body.classList.toggle("simple-view",event.target.checked);
});
let speaking=false;
const readButton=$("readInstructions");
if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))readButton.disabled=true;
readButton.addEventListener("click",()=>{
  if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))return;
  if(speaking){window.speechSynthesis.cancel();speaking=false;readButton.textContent="🔊 Άκουσε τις οδηγίες";return}
  const stage=document.querySelector(".stage:not(.hidden)");
  const heading=stage&&stage.querySelector("h2");
  const instruction=stage&&stage.querySelector(".section-heading p");
  const text=[heading&&heading.textContent,instruction&&instruction.textContent,$("currentInstruction").textContent].filter(Boolean).join(". ");
  if(!text)return;
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang="el-GR";
  utterance.onend=utterance.onerror=()=>{speaking=false;readButton.textContent="🔊 Άκουσε τις οδηγίες"};
  speaking=true;readButton.textContent="■ Σταμάτησε την εκφώνηση";
  window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
});
function sumCounts(counts){return denominations.reduce((s,d)=>s+d*(counts[d]||0),0)}
function moneyImage(value){
  if(value<=2){
    const outer=value===1?"#c6c9c8":"#d2a63b";
    const inner=value===1?"#d8aa3c":"#c7cbca";
    const edge=value===1?"#8d9291":"#987526";
    return `<svg class="money-image coin-image" viewBox="0 0 100 100" role="img" aria-label="Κέρμα ${value} ευρώ"><defs><linearGradient id="coin-${value}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff4bd"/><stop offset=".45" stop-color="${inner}"/><stop offset="1" stop-color="${edge}"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="${outer}" stroke="#7c8180" stroke-width="2"/><circle cx="50" cy="50" r="41" fill="none" stroke="#f7f4e6" stroke-width="1.5"/><circle cx="50" cy="50" r="33" fill="url(#coin-${value})" stroke="${edge}" stroke-width="2"/><circle cx="50" cy="50" r="27" fill="none" stroke="#f7e4a1" stroke-width="1"/><path d="M50 18v7M50 75v7M18 50h7M75 50h7M27 27l5 5M68 68l5 5M73 27l-5 5M32 68l-5 5" stroke="#fff3c0" stroke-width="2"/><text x="50" y="58" text-anchor="middle" font-family="serif" font-size="23" font-weight="700" fill="#55431d">${value}€</text><text x="50" y="68" text-anchor="middle" font-size="5" letter-spacing="1.2" fill="#55431d">EURO</text></svg>`;
  }
  const palettes={5:["#1267a5","#4aa6d8","#b9e2f5"],10:["#d9671e","#f69a3c","#ffd19a"],20:["#387f9c","#a7d5df","#d9eef0"],50:["#98613c","#dfb477","#f0d7a9"]};
  const [dark,light,pale]=palettes[value]||palettes[5];
  return `<svg class="money-image note-image" viewBox="0 0 180 100" role="img" aria-label="Χαρτονόμισμα ${value} ευρώ"><defs><linearGradient id="note-${value}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${pale}"/><stop offset=".48" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient><pattern id="lines-${value}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v5" stroke="${dark}" stroke-opacity=".16" stroke-width="1"/></pattern></defs><rect x="2" y="3" width="176" height="94" rx="9" fill="url(#note-${value})" stroke="${dark}" stroke-width="3"/><rect x="7" y="8" width="166" height="84" rx="6" fill="url(#lines-${value})" stroke="#fff7dc" stroke-opacity=".8" stroke-width="1.5"/><path d="M13 21h154M13 79h154" stroke="#fff" stroke-opacity=".55"/><path d="M59 70V39l18-15 18 15v31h-9V43l-9-8-9 8v27z" fill="${dark}" opacity=".66"/><path d="M66 70V44l11-10 11 10v26M72 70V48h10v22" fill="none" stroke="#fff7e5" stroke-width="2" opacity=".8"/><path d="M119 20v60" stroke="#fff" stroke-width="8" opacity=".22"/><path d="M119 20v60" stroke="${dark}" stroke-width="1" stroke-dasharray="2 2" opacity=".55"/><g fill="#fff9df" opacity=".9"><path d="m37 25 2 5 5 .2-4 3 1.5 5-4.5-2.8-4.5 2.8 1.5-5-4-3 5-.2z"/><path d="m143 62 2 5 5 .2-4 3 1.5 5-4.5-2.8-4.5 2.8 1.5-5-4-3 5-.2z"/><circle cx="150" cy="32" r="2"/><circle cx="29" cy="66" r="2"/></g><text x="15" y="37" font-family="serif" font-size="23" font-weight="700" fill="#fff">${value}</text><text x="17" y="50" font-size="7" font-weight="800" letter-spacing="1" fill="${dark}">EURO</text><text x="164" y="76" text-anchor="end" font-family="serif" font-size="19" font-weight="700" fill="#fff">€</text><text x="90" y="88" text-anchor="middle" font-size="5" font-weight="700" letter-spacing="2" fill="${dark}">ΕΥΡΩ • EURO • ΕΥΡΩ</text></svg>`;
}
function renderMoney(containerId,counts,totalId){
  $(containerId).innerHTML=denominations.map(d=>`
    <button class="money-btn" data-money="${d}" aria-pressed="${Boolean(counts[d])}" aria-label="Προσθήκη ${d} ευρώ">${moneyImage(d)}<span class="money-symbol">${d} €</span><small>${counts[d]?`Επιλέχθηκαν: ${counts[d]}`:"Προσθήκη"}</small></button>`).join("");
  $(containerId).querySelectorAll("[data-money]").forEach(btn=>btn.addEventListener("click",()=>{
    const d=Number(btn.dataset.money);counts[d]=(counts[d]||0)+1;
    const history=containerId==="paymentMoney"?paymentHistory:changeHistory;
    history.push(d);
    updateMoneyTotal(counts,totalId);
    btn.setAttribute("aria-pressed","true");
    if(containerId==="paymentMoney"){$("undoPaymentMoney").disabled=false;$("paymentFeedback").textContent="";$("paymentFeedback").className="feedback";}
    if(containerId==="changeMoney"){$("undoChangeMoney").disabled=false;$("continueToSuccess").classList.add("hidden");$("madeFeedback").textContent="";$("madeFeedback").className="feedback";}
    btn.querySelector("small").textContent=`Επιλέχθηκαν: ${counts[d]}`;
  }));
  updateMoneyTotal(counts,totalId);
}
function updateMoneyTotal(counts,totalId){
  $(totalId).textContent=euro(sumCounts(counts));
  if(totalId==="paidAmount"||totalId==="madeAmount"){
    const history=totalId==="paidAmount"?paymentHistory:changeHistory;
    const calculationId=totalId==="paidAmount"?"paymentCalculation":"changeCalculation";
    $(calculationId).textContent=history.length
      ? `${history.map(euro).join(" + ")} = ${euro(sumCounts(counts))}`
      : "Η πρόσθεση των χρημάτων θα εμφανιστεί εδώ.";
  }
}
function undoMoney(kind){
  const history=kind==="payment"?paymentHistory:changeHistory;
  const counts=kind==="payment"?paymentCounts:changeCounts;
  const denomination=history.pop();
  if(denomination===undefined)return;
  counts[denomination]--;
  if(counts[denomination]<=0)delete counts[denomination];
  if(kind==="payment"){
    $("undoPaymentMoney").disabled=history.length===0;
    $("paymentFeedback").textContent="";$("paymentFeedback").className="feedback";
    renderMoney("paymentMoney",paymentCounts,"paidAmount");
  }else{
    $("undoChangeMoney").disabled=history.length===0;
    $("madeFeedback").textContent="";$("madeFeedback").className="feedback";
    $("continueToSuccess").classList.add("hidden");
    renderMoney("changeMoney",changeCounts,"madeAmount");
  }
}
$("undoProduct").addEventListener("click",undoProduct);
$("undoPaymentMoney").addEventListener("click",()=>undoMoney("payment"));
$("undoChangeMoney").addEventListener("click",()=>undoMoney("change"));
$("clearPayment").addEventListener("click",()=>{paymentCounts={};paymentHistory=[];$("undoPaymentMoney").disabled=true;renderMoney("paymentMoney",paymentCounts,"paidAmount")});
$("checkPayment").addEventListener("click",()=>{
  paid=sumCounts(paymentCounts);
  const target=total+Number($("paymentExtra").value);
  if(paid<target){feedback("paymentFeedback",`Έχεις επιλέξει ${euro(paid)}. Πρόσθεσε χρήματα μέχρι να φτάσεις τον στόχο των ${euro(target)}.`,false);return}
  if(paid>target){feedback("paymentFeedback",`Έχεις επιλέξει ${euro(paid)}. Είναι πάνω από τον στόχο των ${euro(target)}. Αφαίρεσε χρήματα και ξαναδοκίμασε.`,false);return}
  if(paid===0){feedback("paymentFeedback","Διάλεξε πρώτα τα χρήματα με τα οποία θα πληρώσεις.",false);return}
  change=paid-total;
  $("changePaid").textContent=euro(paid);$("changeCost").textContent=euro(total);
  $("changeEquation").innerHTML="";$("changeEquation").classList.add("hidden");changeOperation=null;
  chooseOperation([...document.querySelectorAll(".change-operation")],null);
  resetHint("change");
  $("changeFeedback").textContent="";$("makeChangePanel").classList.add("hidden");
  showStage("changeStage");
});
$("checkChange").addEventListener("click",()=>{
  if(!changeOperation){feedback("changeFeedback","Πρώτα διάλεξε ποια πράξη χρειάζεται.",false);return}
  if(changeOperation!=="subtract"){showHintButton("change");feedback("changeFeedback","Σκέψου ξανά: για τα ρέστα βρίσκουμε τη διαφορά.",false);return}
  const paidInput=$("changePaidInput");
  const costInput=$("changeCostInput");
  const answerInput=$("changeAnswer");
  const enteredPaid=Number(paidInput.value);
  const enteredCost=Number(costInput.value);
  const answer=Number(answerInput.value);
  if([paidInput,costInput,answerInput].some(input=>input.value===""||!Number.isInteger(Number(input.value)))){feedback("changeFeedback","Συμπλήρωσε και τα τρία κουτάκια με ολόκληρα ποσά σε ευρώ.",false);return}
  if(enteredPaid!==paid||enteredCost!==total||answer!==change){showHintButton("change");feedback("changeFeedback","Έλεγξε τα ποσά που πλήρωσες και το κόστος της αγοράς και αφαίρεσε σωστά.",false);return}
  resetHint("change");
  feedback("changeFeedback","Σωστά! Τώρα σχημάτισε τα ρέστα με χρήματα.",true);
  $("makeChangePanel").classList.remove("hidden");$("continueToSuccess").classList.add("hidden");changeCounts={};changeHistory=[];$("undoChangeMoney").disabled=true;renderMoney("changeMoney",changeCounts,"madeAmount");
  $("madeFeedback").textContent="";
  $("makeChangePanel").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
});
$("clearChange").addEventListener("click",()=>{changeCounts={};changeHistory=[];$("undoChangeMoney").disabled=true;$("madeFeedback").textContent="";$("madeFeedback").className="feedback";$("continueToSuccess").classList.add("hidden");renderMoney("changeMoney",changeCounts,"madeAmount")});
$("checkMadeChange").addEventListener("click",()=>{
  $("continueToSuccess").classList.add("hidden");
  const made=sumCounts(changeCounts);
  if(made===change){feedback("madeFeedback","Μπράβο! Σχημάτισες ακριβώς τα ρέστα.",true);$("continueToSuccess").classList.remove("hidden")}
  else if(made<change) feedback("madeFeedback","Δεν έχεις φτάσει ακόμη το ποσό των ρέστων. Πρόσθεσε χρήματα.",false);
  else feedback("madeFeedback","Έχεις βάλει περισσότερα χρήματα από τα ρέστα. Καθάρισε και ξαναδοκίμασε.",false);
});
$("continueToSuccess").addEventListener("click",()=>showStage("successStage"));
function restart(){
  basket={};basketHistory=[];paymentHistory=[];changeHistory=[];selectedOperation=null;changeOperation=null;paymentCounts={};changeCounts={};total=0;paid=0;change=0;$("productLevel").value=String(productLevel);$("productLevel").disabled=false;$("undoPaymentMoney").disabled=true;$("undoChangeMoney").disabled=true;$("continueToPayment").classList.add("hidden");$("continueToSuccess").classList.add("hidden");resetHint("total");resetHint("change");renderProducts();
  $("totalEquation").innerHTML="";$("totalEquation").classList.add("hidden");
  $("changeEquation").innerHTML="";$("changeEquation").classList.add("hidden");
  ["totalFeedback","paymentFeedback","changeFeedback","madeFeedback"].forEach(id=>$(id).textContent="");
  $("makeChangePanel").classList.add("hidden");renderBasket();showStage("shopStage");
}
const restartDialog=$("restartDialog");
function askRestart(){if(typeof restartDialog.showModal==="function")restartDialog.showModal();else if(window.confirm("Η πρόοδός σου θα χαθεί. Θέλεις να ξεκινήσεις από την αρχή;"))restart()}
$("restart").addEventListener("click",askRestart);
$("newPurchase").addEventListener("click",askRestart);
$("cancelRestart").addEventListener("click",()=>restartDialog.close());
$("confirmRestart").addEventListener("click",()=>{restartDialog.close();restart()});
renderCaregiverProducts();
renderProducts();renderBasket();
$("backToShop").setAttribute("aria-label","Επιστροφή στις αγορές χωρίς να χαθεί το καλάθι");
$("backToCalculation").setAttribute("aria-label","Επιστροφή στον υπολογισμό χωρίς να χαθεί η πρόοδος");
$("backToPayment").setAttribute("aria-label","Επιστροφή στην πληρωμή χωρίς να χαθεί η επιλογή χρημάτων");
