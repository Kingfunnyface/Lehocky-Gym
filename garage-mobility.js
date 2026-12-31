// Garage routines. A numeric dose is a timed hold. Text doses are self-paced.
const Mobility = (() => {
  const moves = {
    cat: ['Cat–cow', '8 reps', 'On hands and knees, gently round your back, then lift your chest. Try it seated with hands on thighs.'],
    tilt: ['Pelvic tilts', '10 reps', 'Lie with knees bent. Tip the pelvis to flatten the low back gently, then release.'],
    knee: ['Knee to chest', 20, 'Hug behind one thigh while lying down. Keep the other knee bent and your neck loose.', true],
    hip: ['Standing hip flexor stretch', 20, 'Hold the rack, step one foot back and squeeze that glute. Tuck the pelvis gently and stay tall.', true],
    four: ['Seated figure four', 20, 'Rest an ankle across the opposite thigh if comfortable. Sit tall. Keep the ankle lower if needed and never press on the knee.', true],
    wipers: ['Windshield wipers', '8/side', 'Lie down with knees bent, feet apart. Let knees drift a little each way.'],
    child: ['Supported child’s pose', 30, 'Ease hips toward heels, hands reaching forward. For sensitive knees, reach onto the bench from standing.'],
    breathe: ['Relaxed breathing', 120, 'Sit or lie comfortably. Let your ribs expand and breathe out slowly without holding your breath.'],
    chin: ['Chin tucks', '8 reps', 'Look level and gently slide your chin straight back. Release after each rep.'],
    neck: ['Neck turns', '5/side', 'Turn slowly, keeping shoulders down. Stay in a comfortable range.'],
    trap: ['Side neck stretch', 15, 'Tilt your ear a little toward the same shoulder. Keep both shoulders relaxed. No pulling.', true],
    rolls: ['Shoulder rolls', '10 each way', 'Draw easy circles with relaxed arms. Start small.'],
    wall: ['Wall slides', '8 reps', 'Face a wall. Slide forearms up only as far as you can without shrugging or arching.'],
    chest: ['Doorway chest stretch', 20, 'Rest one forearm low on the frame. Turn away just until you feel a gentle stretch.', true],
    book: ['Open book', '6/side', 'Lie on your side with knees bent together. Open the top arm slowly as you turn your chest.'],
    lat: ['Bench lat stretch', 20, 'Stand with hands on a steady bench. Hinge back gently with soft knees. Use a wall to reach less.'],
    wrist: ['Forearm stretch', 15, 'Reach forward, palm up. Gently ease the fingers down with your other hand.', true],
    circles: ['Ankle circles', '10/side', 'Sit down, lift one heel and circle the foot gently in both directions.'],
    calf: ['Calf stretch', 20, 'Lean on the wall with one foot back. Keep the back heel down and toes forward.', true],
    rocks: ['Ankle rocks', '8/side', 'Hold the rack, rock your front knee toward your toes and keep the heel down.'],
    ham: ['Seated hamstring stretch', 20, 'Sit on the edge of the bench, one heel forward, knee soft. Hinge slightly with a long back.', true],
    quad: ['Side-lying quad stretch', 20, 'Bend your top knee gently. Use a towel around the ankle if needed. Stop if your knee hurts.', true],
    hips: ['Supported hip circles', '8 each way', 'Hold the rack, soften knees and make small slow circles with your hips.'],
    butterfly: ['Supported butterfly', 20, 'Sit tall with soles together and knees supported. Keep feet farther away if tight.'],
    bridge: ['Glute bridges', '8 reps', 'Lie on your back, knees bent. Push through your feet and lift hips slightly without arching.'],
    band: ['Light band pull-aparts', '10 reps', 'At chest height, gently draw hands apart. Use an easy band or just squeeze shoulder blades.'],
    thread: ['Thread the needle', '5/side', 'On all fours, slide one hand under the other arm. For a seated version, turn your ribs slowly.'],
    stance: ['Staggered balance', 15, 'Stand beside the rack, one foot slightly ahead. Keep a hand on the rack and eyes open. Widen feet if needed.', true],
    tandem: ['Tandem balance', 20, 'Hold the rack, eyes open. Place one foot ahead of the other, leaving space to stay steady.', true],
    single: ['Supported one-leg stand', 15, 'Hold the rack, eyes open. Lift one foot slightly or keep toes down like a kickstand.', true],
    march: ['Slow marching', '10/side', 'Hold the rack, lift one knee a little, pause and lower gently. Alternate.'],
    squat: ['Supported squat', '5 reps', 'Hold the rack. Sit back a short distance, heels down, then stand. Use a shallow range.'],
    walk: ['Walk around', 60, 'Stand slowly, then walk at an easy pace.'],
    sit: ['Sit to stand', '5 reps', 'Use a steady chair. Stand and sit slowly, using your hands as needed.'],
    reach: ['Easy overhead reach', '5 breaths', 'Reach only as high as feels comfortable. Lower your arms and breathe out.']
  };
  const recovery = {
    Mon: ['Hips & lower back', 'cat tilt knee hip four wipers child breathe'],
    Tue: ['Neck & shoulders', 'chin neck trap rolls wall chest book lat wrist'],
    Wed: ['Lower body', 'stance circles calf rocks ham quad hips butterfly'],
    Thu: ['Gentle reset', 'neck rolls cat ham hip calf breathe'],
    Sat: ['Full body', 'stance march hips ham quad chest book breathe']
  };
  const focus = {
    Tue: ['Hips & hamstrings', 'cat hip ham bridge rocks', 'four knee wipers butterfly'],
    Thu: ['Neck & shoulders', 'chin neck wall chest book', 'lat band trap wrist'],
    Sat: ['Full body', 'march squat hips hip ham quad calf', 'thread child book four']
  };
  const cooldowns = {
    Mon: ['hip quad','hips chest','hip thread','butterfly wrist'],
    Wed: ['ham wall','book child','four lat','calf cat'],
    Fri: ['four cat','hip rocks','butterfly child','quad book']
  };
  function build(list, phase=0) {
    return list.split(' ').map(id => {
      const [name,dose,cue,sides] = moves[id];
      const seconds = typeof dose === 'number' ? dose + (dose < 30 ? phase*5 : 0) : 0;
      return {id, name, cue, sides, seconds, balance:['stance','tandem','single'].includes(id), label: seconds ? seconds+'s'+(sides?'/side':'') : dose};
    });
  }
  function routine(week,day,round) {
    if (!week) {
      const [title,list] = recovery[day];
      return {title, moves:build(list), time:day==='Thu'?'5–10 min':'10–15 min'};
    }
    const phase = Math.floor((week-1)/4), rotation = (week+round-2)%4;
    if (cooldowns[day]) return {title:'Cooldown',moves:build(cooldowns[day][rotation],phase),time:'5 min'};
    const [title,base,extras] = focus[day];
    const balance = ['stance','tandem','single'][phase];
    const choices = extras.split(' ');
    let list = balance+' '+base+' '+choices[rotation];
    if (phase) list+=' '+choices[(rotation+1)%4];
    if (phase===2) list+=' '+choices[(rotation+2)%4];
    return {title, moves:build(list,phase), time:['6–10 min','10–15 min','12–20 min'][phase]};
  }

  // Use the shared sheet so the main workout clock is untouched. Only an explicit
  // Done records a move, even if the tab was in the background during a hold.
  function guide(items, complete) {
    const box = Log.openSheet('Movement guide',
      '<div class="sheet-top"><div><p class="sheet-goal"></p><h2></h2></div><button class="sheet-x">Close</button></div>'+
      '<p class="move-cue"></p><div class="move-side" aria-live="polite"></div><div class="move-clock"></div>'+
      '<div class="sheet-foot"><button class="skip-move">Skip</button><button class="hold">Start</button><button class="go">Done</button></div>');
    const find = s => box.querySelector(s);
    let index=0, side=0, left, end, interval;
    function stop(){clearInterval(interval);interval=null;}
    box.parentElement.gone=stop;
    function draw(){
      stop();
      const move=items[index];
      find('.sheet-goal').textContent=(complete?'Mobility':'Desk reset')+' · '+(index+1)+' of '+items.length;
      find('h2').textContent=move.name;
      find('.move-cue').textContent=move.cue+(move.balance?' Repeat once if steady.':'');
      find('.move-side').textContent=move.sides?(side?'Right side':'Left side'):'';
      left=move.seconds;
      find('.move-clock').textContent=left?Log.clock(left):move.label;
      find('.hold').hidden=!left;
      find('.hold').textContent='Start';
      find('.go').textContent=move.sides&&!side?'Switch sides':'Done';
      (left?find('.hold'):find('.go')).focus();
    }
    function next(done){
      stop();
      if(done && complete)complete(items[index]);
      if(++index===items.length){Log.closeSheet();return;}
      side=0;draw();
    }
    function advance(){
      if(items[index].sides&&!side){side=1;draw();return;}
      next(true);
    }
    find('.hold').onclick=()=>{
      if(interval){stop();find('.hold').textContent='Resume';return;}
      end=Date.now()+left*1000;
      find('.hold').textContent='Pause';
      interval=setInterval(()=>{
        const nextSecond=Math.max(0,Math.ceil((end-Date.now())/1000));
        if(nextSecond===left)return;
        left=nextSecond;
        find('.move-clock').textContent=Log.clock(left);
        if(!left){
          stop();
          if(items[index].sides&&!side){advance();return;}
          find('.move-side').textContent='Hold complete';
          find('.hold').hidden=true;
          find('.go').focus();
        }
      },200);
    };
    find('.go').onclick=advance;
    find('.skip-move').onclick=()=>next(false);
    draw();
  }
  return {routine,guide,desk:()=>guide(build('walk rolls chin sit reach'))};
})();
