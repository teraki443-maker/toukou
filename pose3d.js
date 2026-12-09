/* ===== 3Dの人形で深度ポーズを作る（v91〜v93） =====
   ・v215：保存の上に「奥行きの明暗」（弱め・ふつう・強め・とても強い）。選んだ強さはこの端末に覚える（localStorage の p3dlv）。DLV・shade
   ・v214：人物の位置の欄に「仰向けに倒す」「体を起こす」、視点に「脚の方から」を足した（深度が 脚→腰→胸→頭 の順に奥へなるように）。深度の画像の明暗を強めた（shade の DEPTH_INV・DEPTH_LO）
   ・人形：models/female.glb・male.glb（Quaternius「Universal Base Characters」、CC0。models/LICENSE-models.txt）
   ・three.js 0.160.0 を jsdelivr から読み込む（index.html の importmap。sw.js が端末にしまうので、2回目からはネットなしで動く）
   ・関節は「前後・左右・ひねり」の角度で覚える（ang[骨]=[前後,左右,ひねり]、度）。ふつうに曲がる範囲（LIM）より10度先で止める。
       向きの決まり：前後の＋は前へ（ひざは－で曲がる）、左右の＋は体の外へ（腕・脚を広げる）、胴・首は＋で左へ傾く。
       骨の回り方 ＝ 前後の回り × 左右の回り ×（二の腕は 腕を下ろす回り）× 休めの姿勢 × ひねり（前後・左右の軸は親の骨といっしょに動く）。
       二の腕は、腕を下ろした形が 0°（前後＝前へ振る、左右＝横へ広げる。T の形は 左右 80°）。
   ・関節を選ぶと、赤（前後）・緑（左右）・青（ひねり）の輪が出る。輪を指でなぞると、その向きに回る。
   ・人物は2人まで（figs）。人物ごとに 人形・関節の角度・位置（x,y,z、m）・大きさ。
     位置は数字か ▲▼ で動かし、「地面につける」で体のいちばん低い所を床（高さ0）に合わせる。
   ・変更は直近5回まで戻せる（undo）。
   ・何もない所を長押し（0.45秒）してからなぞると、カメラが平行に動く（向きは変わらない）。
   ・人物・物体を長押ししてからなぞると、その人物・物体ぜんたいが回る（v110・v111）。関節の角度は変わらない。
       左右になぞる → 床の上で回る（人物は向き f.yaw、度）。上下になぞる → 前後に傾く（人物は傾き f.tilt、度。v111）。
       人物の回り方 ＝ 上の軸のまわりに yaw × 人物の左の軸（frame.lf）のまわりに tilt（＋で前へ倒れる）。
       回る中心は、足もとの真上の、体の真ん中の高さ（f.ctr.y）。保存するポーズの figs[i].yaw・tilt。
       上下になぞったとき、人物の前がカメラの方を向いていれば前へ倒し、背中が向いていれば後ろへ倒す（指を下へ動かすと、頭がこちらへ来る）。
       物体は、左右 → 床の上で回る、上下 → カメラの横の軸のまわりに回る（rot に直して入れる）。
       回している間は、ガイドの輪を出す（v112。sgiz）。青い輪＝床の上で回る（左右になぞる）、赤い輪＝前後に傾く（上下になぞる）。
       なぞっている向きの輪を濃く、もう一方を薄くする。回している相手は S.spinG（{t,i,dir}）。
   ・頭と首の連動（v112）：頭（Head）を回すと、首（neck_01）も同じ向きに回る（半分ずつ。片方が止まる所まで来たら、もう片方が残りを回す）。
       関節の欄の「🔗 首と連動」で切りかえる（S.hlink。はじめはオン）。「この関節を戻す」も、連動のときは首もいっしょに戻す。
   ・顔の向きの矢印（v115）：頭（Head）を選ぶと、顔の前から出るオレンジの矢印（farr）を出す。矢印の先をなぞると、その向きを顔が向く。
       矢印の先は、頭のまわりの球（半径＝矢印の長さ）の上を動く（指の下の、今の先にいちばん近い点）。
       向く角度は、頭（と首。連動のとき）の「前後」と「ひねり」を、数で少しずつ合わせて求める（aimHead。左右の傾きはそのまま）。
       顔の前の向きは、作ったときの体の前（frame.fw）を頭の骨の中の向きに直して覚える（f.faceL・f.faceUpL）。
   ・手の向きの矢印（v116）：手首（hand_l・hand_r）を選ぶと、手首から指の向きへオレンジの矢印を出す。矢印の先をなぞると、指がその向きを向く。
       手首の「前後」「左右」と、ひじ（lowerarm）の「ひねり」の3つを、数で少しずつ合わせて求める（aimHand。動きの少ない答えを選ぶ）。
       指の向きは、作ったときの手首→中指の付け根（middle_01）を、手首の骨の中の向きに直して覚える（f.handL_l・f.handL_r）。
   ・おなか（v120）：bellyShape。胸の付け根の下（yTop）から股の上（yBot）までを、なだらかな山の形で前へ出す。
       いちばん出る所は上から6割ほど（へその少し下）。上・下の端はなめらかに 0 へ（みぞおちだけが出たり、下腹が段になったりしない）。
       横はおなかの幅（W）で丸く、少し横へもふくらむ。男性も同じ。
   ・バーのある行の数字の横に ↺（リセット）ボタン（v120）。押すと、ふつうの値（位置 0、伸縮・体型 100% など）に戻す。
   ・足先の向きの矢印（v121）：足首（foot_l・foot_r）を選ぶと、足首から足先（ball）へ矢印。なぞると、足首の前後・左右と、もものひねりで足先をその向きへ（aimHand と同じ）。
   ・v130：うつ伏せ・腕枕をひじ・ひざが床に付く形に直し、まっすぐ仰向けとグラマー10個を足した。ポーズの画面を「最初からある」「保存した」のタブにし、最初からあるポーズはカテゴリのボタン（グラマーは g:'glamour'）と名前・タグで探す欄で絞り込み、絵を並べて押すと呼び出す形にした（drawPre）。
   ・v129：「がに股・両手を膝に」の腰を落とし（ももがほぼ水平）、「蹲踞」は足の裏を地面に付けて手をひざに乗せた。どちらも足の裏は平ら。
   ・v128：最初からあるポーズの「つま先立ちでしゃがみ開脚・両手を床へ」を消し、「がに股・両手を膝に」「蹲踞（そんきょ）」を足した。
   ・v127：深度ポーズとして保存するとき、人物ごとの画像の中の左右の位置と体の向き（meta.view）も渡す（figView。シーンで立ち位置・向きのタグを作る）。
   ・v126：保存したポーズの「入れかえる」で、体に付けていた物体が消えていたのを直した（keepAtt・reAtt。作り直した同じ番号の人物に付け直す）。
   ・v125：最初からあるポーズの「仰向け・胸を反らす」を消し、「両膝を立てて仰向け」を足した。
   ・ねじれても細くならない（v124）：ふつうの骨の曲げ方（頂点を骨の行列の重みで混ぜる）は、強くねじると関節が包み紙のように細くなる。
       描くときに、デュアルクォータニオンの曲げ方（回転と移動を混ぜるので太さが保たれる）を DQK（9 割）、ふつうの曲げ方を 1 割で混ぜる（dqShader）。
       180° ねじっても、もとの太さの 9 割ほどが残る。骨の行列には人物の位置・大きさ・伸縮（St の世界の行列 P）が入っているので、
       P⁻¹ をかけて回転と移動だけにしてから混ぜ、最後に P をかける（dqHook が描く直前に P を入れる）。深度の画像（linMat）も同じ。
       体の点を選ぶ・地面に付けるなどの計算（CPU）は、今までのふつうの曲げ方のまま（差はわずか）。
   ・前と背中の色（v123）：人形の前の面は明るいうすいオレンジ、背中の面は暗い青（白黒でも分かるように明るさを大きく変える。paintFB。作ったときの立ち姿で、面の向きと体の前 fw の内積から決め、境目はなだらかに）。
       頂点の色なので、体を曲げても回しても色は付いたまま。深度の画像は別の材質で描くので、色は入らない。
   ・制限なしの輪（v123）：「角度の制限をなくす」がオンのときは、関節の輪を、その関節の角度が 0° のときの向き（axisRest。親の骨に付いた向き）で出す。
       大きく曲げても輪が重なったり傾いたりしない。輪をなぞると、その軸のまわりに骨を回し、前後・左右・ひねりの数は回したあとの向きから求め直す（rotFree・fitAng）。
       頭（首と連動のとき）は、首と頭を半分ずつ同じ軸のまわりに回す。－5°・＋5° と数字の欄は、今までどおり前後・左右・ひねりの数を変える。
   ・v122：最初からあるポーズを3つ足した（仰向け・胸を反らす／つま先立ちでしゃがみ開脚・両手を床へ／膝を開いた正座で前に両手をつく）。
       左上の ✕ やスマホの「戻る」で閉じるときは「戻りますか？」と聞く（LEAVE_Q・window.__p3dOk）。
   ・I字のポーズ（v121）：股の関節を 175°＋ひねり 30° にしていたので、ねじれて細くなっていた。腰の傾き 35° と股 140° に分け、ひねりをなくした。
   ・胸の形（v116・v118）：bustShape。付け根の楕円（上は鎖骨の下、下は付け根の線まで。その下の肋骨は動かさない）の中を、
       体の中の中心から外へ広げる（前だけでなく上下・左右にも。上へは控えめ）。真ん中は同じだけ広げ、縁だけなめらかに 0 へ（とがらない）。
       大きくすると、付け根の上を中心に下へ回して、重さでたれる形にする（下側ほど強く。大きいほど強く）。
   ・上半身（肩・二の腕・ひじ・手首）・下半身（もも・ひざ・足首）を、左右どちらかに合わせて対称にできる（角度の決まりが左右で鏡写しなので、角度をそのまま写す）。
   ・最初からあるポーズ（PRESETS）。呼び出すと、名前・タグ・カテゴリも覚え、保存するときに部品に入れる（onSave の3つめ）。
   ・深度の画像は、手前ほど白、奥ほど黒（背景は透明）。800×912 の PNG。
   ・open3D({pose,onSave,lib}) で開く。
       pose={figs:[{model,a:{骨:[前後,左右,ひねり]},pos:[x,y,z],scale}],cam:{p,t}}（v92 の pos:[x,z] も読める）
       onSave(blob,pose,meta)、meta={name,tags,cat}（最初からあるポーズを使ったとき）。lib は保存したポーズの入れ物（list・save・del）。
       blib は保存した体型の入れ物（list・save・del。{id,name,body,model,created}）。なければ、この端末の localStorage にしまう。
   ・物体（v96）：glb ファイルを取り込んで、人物のほかに置ける（椅子・ベッド・車など）。
       取り込んだ glb は、この端末の IndexedDB「toukou3d」にしまう（list：名前など、data：ファイルの中身）。次からは「📦 物体」から呼び出せる。
       物体ごとに 位置（x,y,z、m）・角度（x,y,z、度）・伸縮（x,y,z、倍）。深度の画像にも写る。
       角度は、関節と同じく赤（X）・緑（Y）・青（Z）の輪をなぞって回す（v97。軸は物体といっしょに傾く）。
   ・人物ごとのタグ（v98）：figs[i].tags。「📂 ポーズ」で入れて保存する。深度ポーズとして保存すると、onSave の meta に tags（人物1）・tags2（人物2）・n（人数）を渡す。
     保存したポーズの呼び出し：足す（addPose）・入れかえる（loadPose）・形だけ当てる（applyOne、1人のポーズだけ）。
   ・体の伸縮（v100・v102）：figs[i].scl=[横幅,高さ,厚み]（倍、0.5〜2）。腰を中心に、体の向き（左・上・前。腰の回りといっしょに回る）に沿って伸び縮みさせる（f.St の行列）。足もとの高さは変えない。
   ・体型（v105）：figs[i].body={キー:倍}（1＝ふつう。ふつうのキーは入れない。キーは下の BODY）。部位ごとの太さ・厚み・長さ、頭・手・足の大きさ、胸・お尻・おなかのふくらみ。
       作り方：休めの姿勢の体の形（頂点）を、骨の重み（スキンウェイト）で部位ごとに伸び縮みさせ、骨の位置も合わせて動かしてから、骨の「休めの形」を作り直す（applyBody）。
       こうすると、ポーズを付けても形がくずれず、深度の画像にもそのまま写る。体型は人物ごと・ポーズといっしょに保存され、体型だけを名前を付けて保存・呼び出しもできる（o.blib）。
   ・体に付ける物体（v106）：物体を人物の部位（ATT の骨）に付けると、ポーズを変えても一緒に動く（o.att。attSync）。保存は objs[i].att={f,b,p,q}。
       体型・持ち物のセット：体型＋その人物に付けた物体（items）を名前を付けて保存・呼び出し（o.blib）。def=1・2 のセットは、新しく開いたとき・2人目を足したときに、はじめから使う。
   ・下絵（v109）：3Dの画面の後ろに画像を出して、見ながらポーズを合わせる（「🖼 下絵」）。貼り付け（PC は Ctrl＋V も）か写真を選ぶ。
       canvas の CSS の背景に出すので、深度の画像・PNG・保存したポーズの小さい絵には入らない。濃さ・大きさ・位置・左右反転を変えられる。
       下絵は保存しない（REF。アプリを閉じるまで、3Dの画面を開き直しても残る）。
   ・v104：最初からあるポーズに「横向き寝・頬杖」を足した（脚をそろえて、体ぜんぶを床に）。
   ・v103：最初からあるポーズを4つ足した（タグ付き。呼び出すと選んでいる人物のタグに入る）。ひじの左右を ±45° に。
     「🔓 角度の制限をなくす」ボタン（S.nolim）。ふつうの範囲を超える角度のポーズを呼び出すと、制限を自動でなくす（overLim）。
   ・v101：人物の並びに物体（📦）も入れて選べる。戻すは5回まで。輪の上からでもダブルタップで移動の矢印。
     3Dの画面はいつも上に止まる。位置・伸縮の欄にシークバー（▲▼・数字と合わせて3通り）。
   ・移動の矢印（v99）：人物・物体をダブルタップすると、X・Y・Z の矢印（mgiz）が出る。矢印をなぞると、その軸の向きに動く（S.mv）。
   ・深度の画像（v99）：距離を 16bit で測り、明るさは 1/z。外れ値を除いて広げ、重なりの境目を少し暗くし、2倍で作って縮める（measure・shade・depthCanvas）。
       物体を選んでいるときは、設定が道具の欄のいちばん上に出て、3Dの画面が上に止まる（#p3d に class p3om）。
       pose.objs=[{id,name,pos:[x,y,z],rot:[x,y,z],scl:[x,y,z]}]。id は取り込んだ glb の id（別の端末では見つからないので、置かない）。
       物体の中心が位置の点。大きすぎる・小さすぎる glb（いちばん長い辺が 20m より上、2cm より下）は、1m に合わせて読み込む。 */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {clone as cloneSkel} from 'three/addons/utils/SkeletonUtils.js';

const OW=800,OH=912,D2R=Math.PI/180,MARGIN=10,UNDO=5;
/* 選べる関節（骨・呼び名・種類）。左右は人形から見た左右。種類：torso 胴・首、arm 腕、leg 脚、foot 足首 */
const JOINTS=[['pelvis','腰（体ぜんたい）','torso'],['spine_01','おなか','torso'],['spine_03','胸','torso'],['neck_01','首','torso'],['Head','頭','torso'],
  ['clavicle_l','左肩','arm'],['upperarm_l','左の二の腕','arm'],['lowerarm_l','左ひじ','arm'],['hand_l','左手首','arm'],
  ['clavicle_r','右肩','arm'],['upperarm_r','右の二の腕','arm'],['lowerarm_r','右ひじ','arm'],['hand_r','右手首','arm'],
  ['thigh_l','左もも','leg'],['calf_l','左ひざ','leg'],['foot_l','左足首','foot'],['thigh_r','右もも','leg'],['calf_r','右ひざ','leg'],['foot_r','右足首','foot']];
const CHILD={pelvis:'spine_01',spine_01:'spine_02',spine_03:'neck_01',neck_01:'Head',clavicle_l:'upperarm_l',upperarm_l:'lowerarm_l',lowerarm_l:'hand_l',hand_l:'middle_01_l',
  clavicle_r:'upperarm_r',upperarm_r:'lowerarm_r',lowerarm_r:'hand_r',hand_r:'middle_01_r',thigh_l:'calf_l',calf_l:'foot_l',foot_l:'ball_l',thigh_r:'calf_r',calf_r:'foot_r',foot_r:'ball_r'};
/* ふつうに曲がる範囲（度）[前後, 左右, ひねり]。休めの姿勢からの角度（二の腕だけは、腕を下ろした形が 0°。横に広げると 左右 80°）。ここから10度先で止める */
const LIM={pelvis:[[-180,180],[-180,180],[-180,180]],spine_01:[[-30,50],[-35,35],[-35,35]],spine_03:[[-25,35],[-25,25],[-30,30]],neck_01:[[-45,50],[-35,35],[-70,70]],Head:[[-30,30],[-25,25],[-20,20]],
  clavicle:[[-20,20],[-15,35],[-10,10]],upperarm:[[-60,180],[-20,180],[-90,90]],lowerarm:[[0,150],[-45,45],[-80,80]],hand:[[-80,80],[-25,35],[-10,10]],
  thigh:[[-30,125],[-30,45],[-45,45]],calf:[[-150,0],[-5,5],[-20,20]],foot:[[-80,30],[-30,30],[-20,20]]};
const limOf=b=>LIM[b]||LIM[b.replace(/_[lr]$/,'')];
const AXN=['前後','左右','ひねり'],AXC=[0xe03131,0x2f9e44,0x1c7ed6];
const MODELS={female:'女性',male:'男性'};
/* 最初からあるポーズ。a は関節の角度 [前後,左右,ひねり]。tags はプロンプトに入るタグ、cat は深度ポーズのカテゴリ、view は呼び出したときのカメラ */
const PRESETS=[
  {name:'うつ伏せ・腕枕',tags:'lying, on stomach, head on arms',cat:'lie',view:'side',pose:{figs:[{a:{pelvis:[88,0,0],thigh_l:[10,5,0],thigh_r:[10,5,0],calf_l:[-25,0,0],calf_r:[-25,0,0],foot_l:[-40,0,0],foot_r:[-40,0,0],neck_01:[-30,0,0],Head:[-15,0,0],upperarm_l:[130,-40,-40],upperarm_r:[130,-40,-40],lowerarm_l:[90,0,0],lowerarm_r:[90,0,0]}}]}},
  {name:'しゃがみ・膝に手',tags:'squatting, hands on own knees',cat:'squat',view:'side',pose:{figs:[{a:{spine_01:[30,0,0],spine_03:[15,0,0],neck_01:[-25,0,0],Head:[-10,0,0],upperarm_l:[20,15,0],upperarm_r:[20,15,0],lowerarm_l:[110,0,0],lowerarm_r:[110,0,0],thigh_l:[110,15,0],thigh_r:[110,15,0],calf_l:[-140,0,0],calf_r:[-140,0,0],foot_l:[30,0,0],foot_r:[30,0,0]}}]}},
  {name:'前かがみ・膝に手',tags:'leaning forward, bent over, hands on own knees',cat:'lean',view:'side',pose:{figs:[{a:{pelvis:[60,0,0],thigh_l:[85,5,0],thigh_r:[85,5,0],calf_l:[-45,0,0],calf_r:[-45,0,0],foot_l:[20,0,0],foot_r:[20,0,0],spine_01:[15,0,0],spine_03:[5,0,0],neck_01:[-40,0,0],Head:[-15,0,0],upperarm_l:[45,-10,0],upperarm_r:[45,-10,0],lowerarm_l:[5,0,0],lowerarm_r:[5,0,0]}}]}},
  {name:'女の子座り・両手を腿に',tags:'wariza, sitting, hands on own thighs',cat:'wariza',view:'front',pose:{figs:[{a:{spine_01:[5,0,0],neck_01:[5,0,0],upperarm_l:[25,-10,0],upperarm_r:[25,-10,0],lowerarm_l:[5,0,0],lowerarm_r:[5,0,0],thigh_l:[65,0,45],thigh_r:[65,0,45],calf_l:[-140,0,0],calf_r:[-140,0,0],foot_l:[-80,0,0],foot_r:[-80,0,0]}}]}},
  {name:'四つん這い',tags:'all fours',cat:'other',view:'side',pose:{figs:[{a:{pelvis:[78,0,0],thigh_l:[78,5,0],thigh_r:[78,5,0],calf_l:[-90,0,0],calf_r:[-90,0,0],foot_l:[-60,0,0],foot_r:[-60,0,0],neck_01:[-40,0,0],Head:[-20,0,0],upperarm_l:[73,-3,0],upperarm_r:[73,-3,0],lowerarm_l:[10,0,0],lowerarm_r:[10,0,0],hand_l:[80,0,0],hand_r:[80,0,0]}}]}},
  /* v103：posewear.art（ポーズ集）を参考に足した4つ（v104 で横向き寝・頬杖を足して5つ）。タグは同じサイトの英語プロンプトをもとにした（壁・I字はサイトにないので、こちらで決めた） */
  {name:'立ち・脚を開いて両手を腰',tags:'standing, legs apart, hands on own hips',cat:'stand',view:'front',pose:{figs:[{a:{thigh_l:[0,15,0],thigh_r:[0,15,0],foot_l:[0,-15,0],foot_r:[0,-15,0],upperarm_l:[-15,45,70],upperarm_r:[-15,45,70],lowerarm_l:[100,0,0],lowerarm_r:[100,0,0]}}]}},
  {name:'前かがみ・腕をだらりと下げる',tags:'bending forward, bent over, arms hanging loose',cat:'lean',view:'side',pose:{figs:[{a:{pelvis:[70,0,0],thigh_l:[70,4,0],thigh_r:[70,4,0],calf_l:[-5,0,0],calf_r:[-5,0,0],spine_01:[15,0,0],spine_03:[5,0,0],neck_01:[-15,0,0],upperarm_l:[88,0,0],upperarm_r:[88,0,0],lowerarm_l:[10,0,0],lowerarm_r:[10,0,0]}}]}},
  /* v104：左を下にして体ぜんぶを床につけ、ひざを少し曲げて脚をそろえる。下（左）の手で頬杖、上（右）の手は腰に（ユーザーの参考の絵に合わせ、ユーザーがプレビューで調整した角度） */
  {name:'横向き寝・頬杖',tags:'lying, on side, head propped on hand, head rest, legs together, hand on own hip',cat:'lie',view:'front',pose:{figs:[{a:{pelvis:[0,83.5,0],spine_01:[0,-12.9,1.2],spine_03:[0,10,0],neck_01:[0,10,0],Head:[0,-35,0],thigh_l:[30,-8,1.2],thigh_r:[30,-8,-2.2],calf_l:[-60,0,0],calf_r:[-60,0,0],foot_l:[-15,0,0],foot_r:[-15,0,0],upperarm_l:[0,120,-75],lowerarm_l:[116.6,0,0],upperarm_r:[-20,10,40],lowerarm_r:[60,0,0]}}]}},
  {name:'壁に手をついて腰を突き出す',tags:'standing, bent over, leaning forward, hands on wall, arched back, hips pushed back',cat:'lean',view:'side',pose:{figs:[{a:{pelvis:[80,0,0],thigh_l:[88,12,0],thigh_r:[88,12,0],calf_l:[-5,0,0],calf_r:[-5,0,0],foot_l:[5,0,0],foot_r:[5,0,0],spine_01:[-20,0,0],spine_03:[-10,0,0],neck_01:[-40,0,0],Head:[-15,0,0],upperarm_l:[125,0,0],upperarm_r:[125,0,0],lowerarm_l:[10,0,0],lowerarm_r:[10,0,0]}}]}},
  {name:'立ち・片脚を肩まで上げて足首を持つ（I字）',tags:'standing, standing split, standing on one leg, leg up, holding own ankle',cat:'stand',view:'front',pose:{figs:[{a:{pelvis:[0,-35,0],spine_01:[0,35,0],neck_01:[0,8,0],thigh_l:[0,140,0],thigh_r:[0,32,0],foot_l:[30,0,0],upperarm_l:[15,185,0],lowerarm_l:[25,0,0],upperarm_r:[0,80,0],lowerarm_r:[10,0,0]}}]}},
  /* v122：ai-pose-gallery.pages.dev（ポーズ集）を参考に足した3つ（v125 で「仰向け・胸を反らす」を「両膝を立てて仰向け」に入れかえた。頭は床、両膝を立てて足の裏を床に、腕は体の脇で手のひらを床に）。サイトにタグがないので、タグはこちらで決めた。
     しゃがみ・正座で両手を床につくポーズは、人形の腕が短めなので、上体を少し前に倒して手を床に届かせている */
  {name:'両膝を立てて仰向け',tags:'lying, on back, knees up, feet on floor, arms at sides, hands on floor',cat:'lie',view:'side',pose:{figs:[{a:{pelvis:[-90,0,0],thigh_l:[70,4,0],thigh_r:[70,4,0],calf_l:[-130,0,0],calf_r:[-130,0,0],foot_l:[-25,0,0],foot_r:[-25,0,0],upperarm_l:[-9,10,0],upperarm_r:[-9,10,0],lowerarm_l:[0,0,75],lowerarm_r:[0,0,75]}}]}},
  {name:'膝を開いた正座で前に両手をつく',tags:'sitting, seiza, knees apart, hands on ground, leaning forward',cat:'sit',view:'front',pose:{figs:[{a:{spine_01:[35,0,0],spine_03:[10,0,0],neck_01:[-35,0,0],Head:[-15,0,0],thigh_l:[75,45,0],thigh_r:[75,45,0],calf_l:[-165,0,0],calf_r:[-165,0,0],foot_l:[-70,0,0],foot_r:[-70,0,0],upperarm_l:[60,-10,0],upperarm_r:[60,-10,0],hand_l:[70,0,0],hand_r:[70,0,0]}}]}},
  {name:'がに股・両手を膝に',tags:'squatting, wide stance, spread legs, bowlegged pose, hands on own knees, feet flat on ground',cat:'squat',view:'front',pose:{figs:[{a:{spine_01:[15,0,0],neck_01:[-9,0,0],Head:[-5,0,0],thigh_l:[30,90,-60],thigh_r:[30,90,-60],calf_l:[-90,0,0],calf_r:[-90,0,0],upperarm_l:[0,25,0],upperarm_r:[0,25,0],lowerarm_l:[15,0,0],lowerarm_r:[15,0,0]}}]}},
  {name:'蹲踞（そんきょ）',tags:'squatting, deep squat, knees apart, feet flat on ground, hands on own knees',cat:'squat',view:'front',pose:{figs:[{a:{pelvis:[10,0,0],spine_01:[5,0,0],neck_01:[-3,0,0],thigh_l:[125,45,20],thigh_r:[125,45,20],calf_l:[-150,0,0],calf_r:[-150,0,0],foot_l:[40,0,0],foot_r:[40,0,0],upperarm_l:[0,35,0],upperarm_r:[0,35,0],lowerarm_l:[70,0,0],lowerarm_r:[70,0,0],hand_l:[0,30,0],hand_r:[0,30,0]}}]}},
  /* v130：仰向け（まっすぐ）と、wavespeed.ai の AI ポーズギャラリー（グラマー）の名前を参考に作った10個（g:'glamour'。説明が取れなかったので、形とタグはこちらで決めた） */
  {name:'まっすぐ仰向け',tags:'lying, on back, arms at sides, straight legs',cat:'lie',view:'above',pose:{figs:[{a:{pelvis:[-90,0,0],thigh_l:[0,4,-10],thigh_r:[0,4,-10],foot_l:[-15,0,0],foot_r:[-15,0,0],upperarm_l:[-9,15,0],upperarm_r:[-9,15,0],lowerarm_l:[0,0,-60],lowerarm_r:[0,0,-60]}}]}},
  {name:'S字カーブ立ち',g:'glamour',tags:'standing, contrapposto, s-curve, hip shift, hand on own hip',cat:'stand',view:'front',pose:{figs:[{a:{pelvis:[0,8,0],spine_01:[0,-8,0],spine_03:[0,-6,0],neck_01:[0,6,0],thigh_r:[0,-8,0],thigh_l:[20,-5,0],calf_l:[-25,0,0],foot_l:[10,0,0],upperarm_r:[-15,45,70],lowerarm_r:[100,0,0],upperarm_l:[0,12,0],lowerarm_l:[10,0,0]}}]}},
  {name:'髪に手を入れて立つ',g:'glamour',tags:'standing, hands in own hair, arms up, elbows out',cat:'stand',view:'front',pose:{figs:[{a:{pelvis:[0,6,0],spine_01:[0,-5,0],neck_01:[-5,0,0],thigh_l:[10,0,0],calf_l:[-15,0,0],upperarm_l:[20,140,-90],upperarm_r:[20,140,-90],lowerarm_l:[110,0,0],lowerarm_r:[110,0,0]}}]}},
  {name:'頭の上に腕をのせて立つ',g:'glamour',tags:'standing, arms up, arms on own head, elbows out',cat:'stand',view:'front',pose:{figs:[{a:{pelvis:[0,5,0],thigh_l:[10,0,0],calf_l:[-15,0,0],upperarm_l:[0,150,-90],upperarm_r:[0,150,-90],lowerarm_l:[90,0,0],lowerarm_r:[90,0,0]}}]}},
  {name:'立ったままサイドベンド',g:'glamour',tags:'standing, leaning to the side, arm up, hand on own hip',cat:'stand',view:'front',pose:{figs:[{a:{spine_01:[0,20,0],spine_03:[0,15,0],neck_01:[0,5,0],thigh_l:[0,8,0],thigh_r:[0,8,0],upperarm_l:[0,165,0],lowerarm_l:[20,0,0],upperarm_r:[-15,45,70],lowerarm_r:[100,0,0]}}]}},
  {name:'後ろ向きで肩越しに振り返る',g:'glamour',tags:'standing, from behind, looking back, looking over shoulder',cat:'stand',view:'back',pose:{figs:[{a:{pelvis:[0,6,0],spine_03:[0,0,25],neck_01:[0,0,30],Head:[0,0,30],thigh_l:[15,-5,0],calf_l:[-20,0,0],upperarm_l:[0,10,0],upperarm_r:[0,10,0]}}]}},
  {name:'膝立ちで髪に手',g:'glamour',tags:'kneeling, hands in own hair, arms up, arched back',cat:'kneel',view:'front',pose:{figs:[{a:{spine_01:[-8,0,0],spine_03:[-6,0,0],neck_01:[-10,0,0],thigh_l:[0,8,0],thigh_r:[0,8,0],calf_l:[-90,0,0],calf_r:[-90,0,0],foot_l:[-60,0,0],foot_r:[-60,0,0],upperarm_l:[20,140,-90],upperarm_r:[20,140,-90],lowerarm_l:[110,0,0],lowerarm_r:[110,0,0]}}]}},
  {name:'手をついて後ろへもたれる座り',g:'glamour',tags:'sitting, on floor, leaning back, arms behind back, hands on floor, one knee up',cat:'sit',view:'side',pose:{figs:[{a:{pelvis:[-25,0,0],spine_01:[-15,0,0],spine_03:[-7,0,0],neck_01:[28,0,0],thigh_r:[50,4,0],thigh_l:[106,4,0],calf_l:[-100,0,0],upperarm_l:[-30,15,0],upperarm_r:[-30,15,0]}}]}},
  {name:'体育座りで膝を抱える',g:'glamour',tags:'sitting, on floor, hugging own legs, knees up, knees to chest',cat:'sit',view:'side',pose:{figs:[{a:{pelvis:[-10,0,0],spine_01:[20,0,0],thigh_l:[150,5,0],thigh_r:[150,5,0],calf_l:[-150,0,0],calf_r:[-150,0,0],upperarm_l:[40,-10,30],upperarm_r:[40,-10,30],lowerarm_l:[60,0,0],lowerarm_r:[60,0,0]}}]}},
  {name:'仰向けで腕を頭上へ伸ばす',g:'glamour',tags:'lying, on back, arms up, arms above head, one knee up',cat:'lie',view:'side',pose:{figs:[{a:{pelvis:[-90,0,0],thigh_l:[40,0,0],calf_l:[-80,0,0],upperarm_l:[170,0,0],upperarm_r:[170,0,0],lowerarm_l:[20,0,0],lowerarm_r:[20,0,0]}}]}},
  {name:'腹ばいで上体を起こし足を上げる',g:'glamour',tags:'lying, on stomach, propped up on elbows, legs up, feet up',cat:'lie',view:'side',pose:{figs:[{a:{pelvis:[88,0,0],spine_01:[-20,0,0],spine_03:[-15,0,0],neck_01:[-10,0,0],upperarm_l:[60,-20,0],upperarm_r:[60,-20,0],lowerarm_l:[90,0,0],lowerarm_r:[90,0,0],calf_l:[-100,0,0],calf_r:[-80,0,0],foot_l:[-30,0,0],foot_r:[-30,0,0]}}]}}];/* I字（v121）：脚を上げる角度を腰の傾き（35°）と股（140°）に分け、ひねりをなくした（股の関節がねじれて細くならないように）。立つ脚・胴は傾きの分を戻す */
/* ===== 体型（v105） =====
   BODY：[まとまりの名前, [[キー, 呼び名, いちばん小さい倍, いちばん大きい倍], …]]。1＝ふつう（人形のもとの形）。
   太さ：手足は「まわりの太さ（前後も左右も）」、胴は「横幅」。厚み：前後の厚み（手足は太さにさらにかける）。 */
const BODY=[
  ['全体',[['all','全身の太さ',.6,1.8],['allD','全身の厚み',.6,1.8]]],
  ['長さ・肩幅',[['lArm','腕の長さ',.7,1.4],['lLeg','脚の長さ',.7,1.4],['lTor','胴の長さ',.7,1.4],['lNeck','首の長さ',.5,1.8],['shW','肩幅',.6,1.6]]],
  ['頭・首',[['head','頭の大きさ',.7,1.4],['neckW','首の太さ',.6,1.8]]],
  ['胴',[['chW','胸まわりの横幅',.7,1.6],['chD','胸まわりの厚み',.7,1.8],['wW','ウエストの横幅',.6,1.8],['wD','ウエストの厚み',.6,1.8],['hW','腰まわりの横幅',.7,1.6],['hD','腰まわりの厚み',.7,1.8]]],
  ['ふくらみ',[['bust','胸の大きさ',.4,3],['butt','お尻の大きさ',.5,2.2],['belly','おなかの出方',.5,2.5]]],
  ['腕',[['uaW','二の腕の太さ',.6,2],['uaD','二の腕の厚み',.6,1.8],['faW','前腕の太さ',.6,2],['faD','前腕の厚み',.6,1.8],['hand','手の大きさ',.7,1.4]]],
  ['脚',[['thW','太ももの太さ',.6,2],['thD','太ももの厚み',.6,1.8],['caW','ふくらはぎの太さ',.6,2],['caD','ふくらはぎの厚み',.6,1.8],['foot','足の大きさ',.7,1.4]]]];
const BKEY=Object.fromEntries(BODY.flatMap(([,L])=>L.map(r=>[r[0],r])));
/* 最初からある体型（ひな形）。呼び出してから、さらにバーで直せる */
const BODY_PRE=[
  {name:'ふつう',body:{}},
  {name:'やせ型',body:{all:.86,allD:.92,belly:.7,bust:.8,butt:.85,neckW:.9}},
  {name:'スレンダー・脚長',body:{all:.9,lLeg:1.1,wW:.86,wD:.9,thW:.92,caW:.92}},
  {name:'ぽっちゃり',body:{all:1.18,allD:1.12,wW:1.25,wD:1.3,belly:1.8,hW:1.1,thW:1.15,uaW:1.15,faW:1.06,caW:1.1,neckW:1.15,butt:1.3,bust:1.25}},
  {name:'筋肉質',body:{shW:1.2,chW:1.12,chD:1.15,uaW:1.3,faW:1.2,thW:1.2,caW:1.2,neckW:1.25,wW:.95,bust:1.1}},
  {name:'グラマー',body:{bust:1.7,butt:1.5,hW:1.12,wW:.88,wD:.9,thW:1.1}},
  {name:'小柄・子どもっぽい体つき',body:{head:1.15,lLeg:.88,lArm:.92,shW:.85,all:.9,bust:.6,butt:.8,hand:.92,foot:.92}}];
/* 体型をきれいにする：知らないキー・ふつう（1）は除き、範囲に収め、0.01 刻みにする */
const bodyClean=b=>{const o={};if(b&&typeof b==='object')for(const k in b){const r=BKEY[k],v=+b[k];if(r&&isFinite(v)&&Math.abs(v-1)>.004)o[k]=Math.max(r[2],Math.min(r[3],Math.round(v*100)/100));}return o;};
/* 体型の短い説明（一覧に出す） */
const bodySum=b=>{const e=Object.entries(bodyClean(b));if(!e.length)return 'ふつう（すべて100%）';return e.slice(0,6).map(([k,v])=>BKEY[k][1]+' '+Math.round(v*100)+'%').join('・')+(e.length>6?' ほか'+(e.length-6)+'か所':'');};
/* 骨ごとの伸び縮み。w：横・太さ、d：厚み、l：長さ（BODY のキー。配列は平均）。t：胴（横幅と厚みを別々に）、u：その骨から先をまるごと大きく */
const BSEG={pelvis:{t:1,w:'hW',d:'hD'},spine_01:{t:1,w:'wW',d:'wD',l:'lTor'},spine_02:{t:1,w:['wW','chW'],d:['wD','chD'],l:'lTor'},spine_03:{t:1,w:'chW',d:'chD',l:'lTor'},
  clavicle:{l:'shW'},neck_01:{w:'neckW',l:'lNeck'},upperarm:{w:'uaW',d:'uaD',l:'lArm'},lowerarm:{w:'faW',d:'faD',l:'lArm'},thigh:{w:'thW',d:'thD',l:'lLeg'},calf:{w:'caW',d:'caD',l:'lLeg'}};
/* 骨の向きを決める子の骨（CHILD にないもの） */
const BCHILD={spine_02:'spine_03'};
/* 物体を付けられる体の部位（v106）：[骨, 呼び名]。物体はその骨といっしょに動く（ひざは すね の骨のもと＝ひざの所） */
const ATT=[['hand_r','右手'],['hand_l','左手'],['lowerarm_r','右の前腕（ひじから先）'],['lowerarm_l','左の前腕（ひじから先）'],['upperarm_r','右の二の腕'],['upperarm_l','左の二の腕'],['clavicle_r','右肩'],['clavicle_l','左肩'],
  ['Head','頭'],['neck_01','首'],['spine_03','胸'],['spine_01','おなか'],['pelvis','腰'],['thigh_r','右もも'],['thigh_l','左もも'],['calf_r','右ひざ・すね'],['calf_l','左ひざ・すね'],['foot_r','右足'],['foot_l','左足']];
const ATTN=Object.fromEntries(ATT);
const gltfCache={},PRE_IMG={};/* PRE_IMG：最初からあるポーズの絵（作ったら覚えておく） */
const loadModel=name=>gltfCache[name]||(gltfCache[name]=new Promise((res,rej)=>new GLTFLoader().load(new URL('./models/'+name+'.glb',location.href).href,res,undefined,e=>{delete gltfCache[name];rej(e);})));
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hex=c=>'#'+c.toString(16).padStart(6,'0');

/* ===== 取り込んだ glb（物体）の入れ物：IndexedDB「toukou3d」。list={id,name,size,created}、data={id,buf} ===== */
const ODB=(()=>{let p=null;
  const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('toukou3d',1);r.onupgradeneeded=()=>{const d=r.result;for(const s of['list','data'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'});};r.onsuccess=()=>res(r.result);r.onerror=()=>{p=null;rej(r.error);};}));
  const run=(st,mode,fn)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction(st,mode);const q=fn(st.map?st.map(s=>t.objectStore(s)):t.objectStore(st));let out;if(q)q.onsuccess=()=>{out=q.result;};t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>rej(t.error);}));
  return{list:()=>run('list','readonly',s=>s.getAll()).then(r=>(r||[]).sort((a,b)=>b.created-a.created)),
    data:id=>run('data','readonly',s=>s.get(id)),
    add:(m,buf)=>run(['list','data'],'readwrite',([l,d])=>{l.put(m);d.put({id:m.id,buf});}),
    rename:m=>run('list','readwrite',s=>s.put(m)),
    del:id=>run(['list','data'],'readwrite',([l,d])=>{l.delete(id);d.delete(id);})};})();
let glLd=null;
const glLoader=()=>{if(glLd)return glLd;glLd=new GLTFLoader();const d=new DRACOLoader();d.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');glLd.setDRACOLoader(d);glLd.setMeshoptDecoder(MeshoptDecoder);return glLd;};
const parseGlb=buf=>new Promise((res,rej)=>glLoader().parse(buf,'',res,rej));
const objCache={};
const loadObj=id=>objCache[id]||(objCache[id]=ODB.data(id).then(r=>{if(!r||!r.buf)throw new Error('none');return parseGlb(r.buf);}).catch(e=>{delete objCache[id];throw e;}));
const kb=n=>n>=1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB';
/* 物体の数字の欄：p 位置（m、画面は cm）、r 角度（度）、s 伸縮（倍、画面は %） */
const OK={p:{lab:'位置',u:'cm',st:.05,show:v=>Math.round(v*100),read:v=>v/100},r:{lab:'角度',u:'度',st:15,show:v=>Math.round(v),read:v=>v},s:{lab:'伸縮',u:'%',st:.1,show:v=>Math.round(v*100),read:v=>v/100}};
const r4=v=>+(+v).toFixed(4);
const wrapDeg=v=>{v=((v+180)%360+360)%360-180;return v===-180?180:v;};

/* 下絵（v109）。url：画像、urlF：左右反転したもの、w・h：画像の大きさ、op：濃さ（%）、sc：大きさ（%、画面に収まる大きさが100）、x・y：位置（%、右・上が＋）、flip：左右反転 */
/* 奥行きの明暗（v215）。0：弱め（v213 までと同じ）、1：ふつう（v214）、2：強め、3：とても強い */
const DLV=[{ja:'弱め',inv:1,lo:30,g:1},{ja:'ふつう',inv:.4,lo:12,g:1},{ja:'強め',inv:0,lo:6,g:1.3},{ja:'とても強い',inv:0,lo:0,g:1.8}];
const REF={url:'',urlF:'',w:0,h:0,op:60,sc:100,x:0,y:0,flip:false};
export async function open3D(o){o=o||{};
  document.querySelectorAll('#p3d').forEach(x=>x.remove());
  const el=document.createElement('div');el.id='p3d';
  el.innerHTML=`<div class="p3top"><button type="button" class="p3x" data-a="close" aria-label="閉じる">✕</button><b>3Dで深度ポーズを作る</b>
      <button type="button" class="p3ur" data-a="undo" aria-label="戻す">↶ 戻す<i class="p3un"></i></button><button type="button" class="p3ur" data-a="redo" aria-label="進む" hidden>↷ 進む<i class="p3rn"></i></button><button type="button" class="p3lb" data-a="lib">📂 ポーズ</button></div>
    <div class="p3stage"><canvas class="p3cv"></canvas><div class="p3msg">人形を読み込んでいます…</div>
      <div class="p3view">${[['front','正面'],['side','横'],['back','後ろ'],['above','上から'],['below','下から'],['feet','脚の方から']].map(([k,l])=>`<button type="button" data-view="${k}">${l}</button>`).join('')}</div>
      <div class="p3zoom"><button type="button" data-zoom="-1" aria-label="小さく">－</button><button type="button" data-zoom="1" aria-label="大きく">＋</button></div>
      <button type="button" class="p3look" data-a="look">深度で見る</button><button type="button" class="p3refb" data-a="ref">🖼 下絵</button></div>
    <div class="p3tool">
      <!-- 下絵（v109）：3Dの画面の後ろに出す画像。「🖼 下絵」で開く -->
      <div class="p3ref" hidden><div class="p3oh"><b>下絵（3Dの後ろに出す画像）</b><button type="button" data-a="refClose" class="p3oc">✓ 閉じる</button></div>
        <div class="p3row"><button type="button" class="btn sm" data-a="refPaste">📋 貼り付け</button><label class="btn sm ghost">写真を選ぶ<input type="file" accept="image/*" hidden class="p3rin"></label><button type="button" data-a="refOff" class="p3rof">下絵を外す</button></div>
        <div class="p3rpb" contenteditable="true" hidden aria-label="ここに画像を貼り付け"></div>
        <div class="p3rset">
          ${[['op','濃さ',10,100],['sc','大きさ',20,300],['x','左右',-100,100],['y','上下',-100,100]].map(([k,l,mn,mx])=>`<div class="p3pr p3br"><span>${l}<small>（%）</small></span><input type="range" class="p3rg" min="${mn}" max="${mx}" step="1" data-rk="${k}" aria-label="下絵の${l}"><input type="number" inputmode="numeric" step="1" data-rn="${k}" aria-label="下絵の${l}（%）"></div>`).join('')}
          <div class="p3row"><label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;margin-right:6px"><input type="checkbox" class="p3rfl" style="width:20px;height:20px;margin:0">左右反転</label><button type="button" data-a="refReset">位置・大きさを戻す</button></div>
        </div>
        <p class="p3hint" style="margin:4px 0 0">写真やイラストを3Dの後ろに出して、見ながらポーズを合わせられます。<b>深度の画像・PNG には入りません</b>。カメラを回しても下絵は動きません。PCでは Ctrl＋V でも貼り付けられます。下絵は保存されず、アプリを閉じるまで残ります。</p></div>
      <div class="p3figs"></div>
      <div class="p3joint"><span class="p3jn">関節：<b>（体の点をタップ）</b></span> <span class="p3ang"></span>
        <div class="p3leg"><span style="color:${hex(AXC[0])}">● 前後</span><span style="color:${hex(AXC[1])}">● 左右</span><span style="color:${hex(AXC[2])}">● ひねり</span><span>輪を指でなぞると回ります</span><span><b style="color:#f0c49c;text-shadow:0 0 1px #8a6a4a">■</b> 体の前・<b style="color:#34507a">■</b> 背中</span></div>
        <div class="p3row"><button type="button" data-step="-5">－5°</button><button type="button" data-step="5">＋5°</button><button type="button" data-a="hlink" class="p3hl on" hidden>🔗 首と連動：オン</button><button type="button" data-a="resetJ">この関節を戻す</button><button type="button" data-a="armsDown">腕を下ろす</button><button type="button" data-a="resetAll">この人物を戻す</button><button type="button" data-a="nolim" class="p3nl">🔓 角度の制限をなくす</button></div>
        <p class="p3hint p3fh" hidden style="margin:4px 0 0"><b style="color:#e8590c">オレンジの矢印</b>の先（白い玉）をなぞると、<span class="p3fhw">顔</span>がその向きを向きます<span class="p3fhx">（首と連動がオンなら首もいっしょに）</span>。</p>
        <div class="p3sym"><span>左右対称</span><span class="p3sg">上半身<button type="button" data-sym="up" data-from="l">左→右</button><button type="button" data-sym="up" data-from="r">右→左</button></span><span class="p3sg">下半身<button type="button" data-sym="low" data-from="l">左→右</button><button type="button" data-sym="low" data-from="r">右→左</button></span></div></div>
      <div class="p3pos"><div class="p3ph"><b>人物の位置</b><span class="p3u">（cm）</span><span class="p3st">大きさ<button type="button" data-size="-1" aria-label="小さく">－</button><b class="p3sz"></b><button type="button" data-size="1" aria-label="大きく">＋</button></span></div>
        ${[['x','左右'],['y','上下'],['z','奥・手前']].map(([k,l],i)=>`<div class="p3pr"><span>${l}<small>（${k.toUpperCase()}）</small></span><button type="button" data-mv="${i}" data-d="-1" aria-label="${l}を減らす">▼</button><input type="number" inputmode="decimal" step="1" data-pv="${i}" aria-label="${l}（cm）"><button type="button" data-mv="${i}" data-d="1" aria-label="${l}を増やす">▲</button></div>`).join('')}
        <div class="p3pr"><span>向き<small>（度）</small></span><button type="button" data-yaw="-1" aria-label="向きを右へ">▼</button><input type="number" inputmode="decimal" step="1" data-yv aria-label="向き（度）"><button type="button" data-yaw="1" aria-label="向きを左へ">▲</button></div>
        <div class="p3pr"><span>傾き<small>（前後・度）</small></span><button type="button" data-tilt="-1" aria-label="後ろへ傾ける">▼</button><input type="number" inputmode="decimal" step="1" data-tv aria-label="傾き（度）"><button type="button" data-tilt="1" aria-label="前へ傾ける">▲</button></div>
        <div class="p3og">体の伸縮<small>（%）</small></div>
        ${[['横幅','（左右）'],['高さ','（上下）'],['厚み','（前後）']].map(([l,s],i)=>`<div class="p3pr"><span>${l}<small>${s}</small></span><button type="button" data-fk="${i}" data-d="-1" aria-label="${l}を減らす">▼</button><input type="number" inputmode="decimal" step="1" data-fv="${i}" aria-label="${l}（%）"><button type="button" data-fk="${i}" data-d="1" aria-label="${l}を増やす">▲</button></div>`).join('')}
        <div class="p3row"><button type="button" class="btn sm" data-a="ground">⬇ 地面につける</button><button type="button" data-a="sclReset">伸縮を戻す</button></div>
        <div class="p3row"><button type="button" class="btn sm" data-a="lieBack">🛏 仰向けに倒す</button><button type="button" data-a="sitUp">体を起こす</button></div>
        <p class="p3hint" style="margin:4px 0 0">「仰向けに倒す」は、今のポーズのまま、腰の場所を変えずに体ごと後ろへ倒して床に寝かせます（1人のときは、脚の方の斜め上から見る向きにします。2人のときはカメラはそのまま）。頭が奥へ行くので、深度の画像では頭が暗くなります。倒し方は「傾き」の ▲▼ で15度ずつ変えられます。「深度で見る」で確かめられます。</p>
        <p class="p3hint" style="margin:4px 0 0">▲▼ で 5cm ずつ動きます。数字を入れて動かすこともできます。左右は画面の右が＋（正面から見たとき）、上下は上が＋、奥・手前は手前が＋です。動かしたあと「地面につける」を押すと、体のいちばん低い所が地面につきます。体の伸縮は、体の向きに沿って 横幅・高さ・厚み を 5% ずつ変えます（50〜200%。足もとの高さはそのまま）。「大きさ」は形を変えずに全体の大きさを変えます。</p></div>
      <!-- 体型（v105）：部位ごとの太さ・厚み・長さ。名前を付けて保存・呼び出しできる -->
      <div class="p3body"><div class="p3ph"><b class="p3bh">体型</b><span class="p3u">（%。100 がふつう）</span></div>
        <div class="p3row p3bact"><button type="button" class="btn sm" data-a="blib">📂 体型・持ち物のセット</button><button type="button" data-a="bodyReset">ふつうに戻す</button><button type="button" data-a="bodyCopy" class="p3bcp" hidden>もう1人にも写す</button></div>
        ${BODY.map(([g,L],gi)=>`<details class="p3bg"${gi===0?' open':''}><summary>${g}<small data-bgs="${gi}"></small></summary>`
          +L.map(([k,l,mn,mx])=>`<div class="p3pr p3br"><span>${l}</span><input type="range" class="p3rg" min="${Math.round(mn*100)}" max="${Math.round(mx*100)}" step="1" value="100" data-bk="${k}" aria-label="${l}のシークバー"><input type="number" inputmode="numeric" step="1" data-bn="${k}" aria-label="${l}（%）"></div>`).join('')+'</details>').join('')}
        <p class="p3hint" style="margin:6px 0 0">まとまりの名前を押すと開きます。バーをなぞるか数字を入れると、選んでいる人物の体の形がすぐ変わり、深度の画像にもそのまま入ります（足もとの高さはそのまま）。手足の「太さ」はまわりの太さ、「厚み」は前後の厚みです。胴の「横幅」「厚み」は左右と前後を別々に変えます。体型は人物ごとに、ポーズといっしょに保存されます。「📂 体型・持ち物のセット」で、体型と体に付けた物（手に持った棒・ひざの防具など）をまとめて名前を付けて保存し、ほかのポーズや人物に呼び出せます。はじめから使うセットも決められます。</p></div>
      <div class="p3obj"><div class="p3ph"><b>物体（glb）</b><button type="button" class="p3lb" data-a="objLib" style="margin-left:auto">📦 物体を呼び出す</button></div>
        <div class="p3ol"></div></div>
      <!-- 物体の設定。選んでいるときだけ出す。開いたあと、道具の欄のいちばん上へ移す -->
      <div class="p3oe" hidden><div class="p3oh"><b class="p3on"></b><button type="button" data-oa="desel" class="p3oc">✓ 調整を終える</button></div>
          <div class="p3og">角度<small>（輪を指でなぞると回ります）</small></div>
          <div class="p3row p3oax">${['X','Y','Z'].map((x,k)=>`<button type="button" data-oa="ax" data-k="${k}" style="--c:${hex(AXC[k])}">● ${x}</button>`).join('')}<button type="button" data-oa="rs" data-d="-1">－5°</button><button type="button" data-oa="rs" data-d="1">＋5°</button><button type="button" data-oa="rot0">角度を戻す</button></div>
          ${Object.entries(OK).filter(([k])=>k!=='r').map(([k,K])=>`<div class="p3og">${K.lab}<small>（${K.u}）</small>${k==='s'?`<span class="p3st">全体<button type="button" data-oa="sAll" data-d="-1" aria-label="全体を小さく">－</button><button type="button" data-oa="sAll" data-d="1" aria-label="全体を大きく">＋</button></span>`:''}</div>`
            +['X','Y','Z'].map((x,i)=>`<div class="p3pr"><span>${x}<small>${k==='p'?['（左右）','（上下）','（奥・手前）'][i]:''}</small></span><button type="button" data-ok="${k}" data-oi="${i}" data-d="-1" aria-label="${K.lab}${x}を減らす">▼</button><input type="number" inputmode="decimal" step="1" data-ov="${k}" data-oi="${i}" aria-label="${K.lab}${x}（${K.u}）"><button type="button" data-ok="${k}" data-oi="${i}" data-d="1" aria-label="${K.lab}${x}を増やす">▲</button></div>`).join('')).join('')}
          <div class="p3og">体に付ける<small>（手に持たせる・ひざに防具を付ける など）</small></div>
          <div class="p3att"><select class="p3asel" aria-label="物体を付ける人物と体の部位"></select></div>
          <div class="p3row p3arow"><button type="button" class="btn sm" data-oa="attSnap">部位の所へ移して付ける</button><button type="button" data-oa="att">今の位置のまま付ける</button><button type="button" data-oa="detach" class="p3adt">体から外す</button></div>
          <p class="p3hint p3ast" style="margin:4px 0 0"></p>
          <div class="p3row"><button type="button" class="btn sm" data-oa="ground">⬇ 地面につける</button><button type="button" data-oa="scl0">伸縮を戻す</button><button type="button" data-oa="dup">複製</button><button type="button" data-oa="del">この物体を外す</button></div>
          <p class="p3hint" style="margin:4px 0 0">物体のまわりの赤（X）・緑（Y）・青（Z）の輪を指でなぞると、その軸のまわりに回ります（軸は物体といっしょに傾きます）。－5°・＋5° は、選んだ色の軸で回します。▲▼ で 位置は 5cm、伸縮は 10% ずつ変わります。伸縮の「全体」は、形を変えずに大きさだけ変えます。</p></div>
      <p class="p3hint">体の点をタップすると、その関節に輪が出ます。輪を指でなぞると回ります（ふつうに曲がる範囲より10°先で止まります）。左右は人形から見た左右です。何もない所をなぞるとカメラが回り、何もない所を長押ししてからなぞるとカメラが平行に動きます。<b>人物や物体を長押ししてからなぞると、その人物・物体ぜんたいが回ります（左右：床の上で回る、上下：前後に傾く）</b>。2本の指で拡大・移動です。人物や物体を<b>ダブルタップ</b>すると、赤（左右）・緑（上下）・青（奥と手前）の矢印が出て、矢印をなぞるとその向きに動きます（何もない所をタップすると終わります）。「左右対称」の「左→右」は、人形の左側の形を右側に写します。「↶ 戻す」で、直近5回までの変更を戻せます。</p>
      <div class="p3dlv"><span>奥行きの明暗</span>${DLV.map((d,i)=>`<button type="button" data-dlv="${i}">${d.ja}</button>`).join('')}<small>強くすると、手前と奥の濃さの差が大きくなります（AI が奥行きを読み取りやすくなります）。弱めは v213 までと同じ見え方です。押すと「深度で見る」で確かめられます。</small></div>
      <label class="p3sepl"><input type="checkbox" class="p3sep"> 重なった所の境目をはっきりさせる<small>手足が体の前にあるとき、奥側の縁を少し暗くして、AI が手足と体をくっつけたり、形を崩したりしにくくします。</small></label>
      <div class="p3row p3save"><button type="button" class="btn" data-a="save">深度ポーズとして保存</button><button type="button" class="btn ghost" data-a="png">PNG を保存</button></div>
    </div>
    <div class="p3lib" hidden><div class="p3libin"><div class="p3top"><b>ポーズ</b><button type="button" class="p3x" data-a="libClose" aria-label="閉じる">✕</button></div>
      <div class="p3tabs" role="tablist"><button type="button" role="tab" data-ltab="pre"></button><button type="button" role="tab" data-ltab="mine"></button></div>
      <div class="p3pane" data-lpane="pre"><div class="p3pf"><input type="search" class="p3ps" placeholder="名前・タグで探す（例：座り、lying）" aria-label="ポーズを名前・タグで探す"><div class="p3chips"></div></div><div class="p3pre"></div>
        <p class="p3hint" style="padding:6px 10px 0">絵を押すと、選んでいる人物にそのポーズを当てます。名前・タグ・カテゴリも覚えるので、深度ポーズとして保存するときに入ります。</p></div>
      <div class="p3pane" data-lpane="mine">
      <div class="p3row" style="padding:0 10px"><input class="p3nm" placeholder="ポーズの名前（例：2人で並んで立つ）"><button type="button" class="btn sm" data-a="libSave">今のポーズを保存</button></div>
      <div class="p3ltags"></div>
      <p class="p3hint" style="padding:0 10px">保存したポーズには、人物（人形・関節・位置・大きさ・タグ）・物体・カメラが入ります。「足す」は今の人物・物体を残したまま、保存した人物（2人まで）と物体を横に足します。「入れかえる」は保存したときと同じにします。「形だけ当てる」は、選んでいる人物に関節の角度とタグだけを当てます。</p><div class="p3list"></div></div></div></div>
    <div class="p3olib" hidden><div class="p3libin"><div class="p3top"><b>物体（glb）を呼び出す</b><button type="button" class="p3x" data-a="objLibClose" aria-label="閉じる">✕</button></div>
      <div class="p3row" style="padding:0 10px"><label class="btn sm">＋ glb ファイルを取り込む<input type="file" accept=".glb,model/gltf-binary" multiple hidden class="p3oin"></label></div>
      <p class="p3hint" style="padding:0 10px">取り込んだ glb は、この端末の中にしまわれ、次からはこの一覧から呼び出せます（ほかの端末には送られません）。.glb の形のファイルだけ使えます（.gltf は、Blender などで .glb に書き出してください）。</p>
      <div class="p3olist"></div></div></div>
    <div class="p3blib" hidden><div class="p3libin"><div class="p3top"><b class="p3blh">体型・持ち物のセット</b><button type="button" class="p3x" data-a="blibClose" aria-label="閉じる">✕</button></div>
      <div class="p3row" style="padding:0 10px"><input class="p3nm p3bnm" placeholder="セットの名前（例：棒を持った剣士）" enterkeyhint="done" autocomplete="off"><button type="button" class="btn sm" data-a="blibSave">今の人物を保存</button></div>
      <label class="p3sepl" style="padding:0 10px"><input type="checkbox" class="p3bwi" checked> 体に付けた物（手に持った棒・ひざの防具など）もいっしょに保存<small>オフにすると、体型だけを保存します。</small></label>
      <p class="p3hint" style="padding:0 10px">セットには、選んでいる人物の<b>体型</b>と、その人物の<b>体に付けた物体</b>（付けた部位・位置・向き・大きさ）が入ります。「当てる」と、関節の角度はそのままで、体型と付けた物がその人物に付きます（今その人物に付いている物は外れます）。<br>「☆ 最初の人物1」にしたセットは、3Dの画面を新しく開いたときに、はじめから使われます（人形の女性・男性も、そのセットのものになります）。「☆ 最初の人物2」は「＋ 2人目を足す」で足した人物に使われます。もう一度押すとやめます。<br>付けた物は、この端末に取り込んだ glb を使います。ほかの端末では、同じ glb がないと付きません。</p>
      <div class="p3blist"></div>
      <div class="p3top" style="position:static"><b>最初からある体型</b></div><div class="p3bpre"></div></div></div>`;
  document.body.appendChild(el);history.pushState({p3d:1},'');
  const $=s=>el.querySelector(s),$$=s=>[...el.querySelectorAll(s)];
  const cv=$('.p3cv'),stage=$('.p3stage'),msg=$('.p3msg');
  $('.p3tool').prepend($('.p3oe'));/* 物体の設定は、道具の欄のいちばん上（画面のすぐ下）に出す */
  const toast3=t=>{if(window.toast)window.toast(t);};
  const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff,0x555566,1.6));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(1.5,3,2.5);scene.add(dl);
  const grid=new THREE.GridHelper(6,24,0x9aa3b5,0xc9ced8);scene.add(grid);
  const cam=new THREE.PerspectiveCamera(30,OW/OH,0.05,50);
  /* ねじれても細くならない骨の曲げ方（v124）。DQK：デュアルクォータニオンの割合 */
  const DQK=.9,DQKU={value:DQK};/* DQKU：材質の dqK（みんなで同じものを見る） */
  const DQ_PARS=`
uniform mat4 dqP;uniform mat4 dqPi;uniform float dqK;
vec4 dqRot(mat4 a){mat3 m=mat3(normalize(a[0].xyz),normalize(a[1].xyz),normalize(a[2].xyz));float tr=m[0][0]+m[1][1]+m[2][2];vec4 q;
  if(tr>0.){float s=sqrt(tr+1.)*2.;q=vec4((m[1][2]-m[2][1])/s,(m[2][0]-m[0][2])/s,(m[0][1]-m[1][0])/s,.25*s);}
  else if(m[0][0]>m[1][1]&&m[0][0]>m[2][2]){float s=sqrt(1.+m[0][0]-m[1][1]-m[2][2])*2.;q=vec4(.25*s,(m[1][0]+m[0][1])/s,(m[2][0]+m[0][2])/s,(m[1][2]-m[2][1])/s);}
  else if(m[1][1]>m[2][2]){float s=sqrt(1.+m[1][1]-m[0][0]-m[2][2])*2.;q=vec4((m[1][0]+m[0][1])/s,.25*s,(m[2][1]+m[1][2])/s,(m[2][0]-m[0][2])/s);}
  else{float s=sqrt(1.+m[2][2]-m[0][0]-m[1][1])*2.;q=vec4((m[2][0]+m[0][2])/s,(m[2][1]+m[1][2])/s,.25*s,(m[0][1]-m[1][0])/s);}
  return normalize(q);}
vec4 dqDual(vec4 q,vec3 t){return .5*vec4(q.w*t+cross(t,q.xyz),-dot(t,q.xyz));}
`;
  const DQ_SKIN=`
#ifdef USE_SKINNING
  vec4 skinVertex=bindMatrix*vec4(transformed,1.0);
  vec4 skinned=vec4(0.0);
  skinned+=boneMatX*skinVertex*skinWeight.x;skinned+=boneMatY*skinVertex*skinWeight.y;skinned+=boneMatZ*skinVertex*skinWeight.z;skinned+=boneMatW*skinVertex*skinWeight.w;
  if(dqK>0.){mat4 mX=dqPi*boneMatX,mY=dqPi*boneMatY,mZ=dqPi*boneMatZ,mW=dqPi*boneMatW;
    vec4 qX=dqRot(mX),qY=dqRot(mY),qZ=dqRot(mZ),qW=dqRot(mW);
    float wX=skinWeight.x,wY=skinWeight.y*(dot(qY,qX)<0.?-1.:1.),wZ=skinWeight.z*(dot(qZ,qX)<0.?-1.:1.),wW=skinWeight.w*(dot(qW,qX)<0.?-1.:1.);
    vec4 b0=qX*wX+qY*wY+qZ*wZ+qW*wW,be=dqDual(qX,mX[3].xyz)*wX+dqDual(qY,mY[3].xyz)*wY+dqDual(qZ,mZ[3].xyz)*wZ+dqDual(qW,mW[3].xyz)*wW;
    float l=length(b0);if(l>1e-6){b0/=l;be/=l;vec3 p=skinVertex.xyz;
      vec3 r=p+2.*cross(b0.xyz,cross(b0.xyz,p)+b0.w*p)+2.*(b0.w*be.xyz-be.w*b0.xyz+cross(b0.xyz,be.xyz));
      skinned=mix(skinned,dqP*vec4(r,1.0),dqK);}}
  transformed=(bindMatrixInverse*skinned).xyz;
#endif
`;
  const dqShader=vs=>vs.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\n'+DQ_PARS).replace('#include <skinning_vertex>',DQ_SKIN);
  /* 深度を測る材質（v99）：カメラからの距離（near〜far を 0〜1）を、R と G の2つで 16bit にしまう。骨で曲げた体にも効く */
  const linMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uN:{value:.1},uF:{value:10},dqP:{value:new THREE.Matrix4()},dqPi:{value:new THREE.Matrix4()},dqK:{value:0}},
    vertexShader:dqShader('#include <common>\n#include <skinning_pars_vertex>\nvarying float vZ;\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvZ=-mvPosition.z;}'),
    fragmentShader:'uniform float uN,uF;varying float vZ;void main(){float d=clamp((vZ-uN)/(uF-uN),0.,1.)*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}'});
  /* 「深度で見る」の絵を画面いっぱいに貼る板 */
  const dvScene=new THREE.Scene(),dvCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),dvMat=new THREE.MeshBasicMaterial({toneMapped:false});dvScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),dvMat));let dvTex=null;
  /* 重なりの境目をはっきりさせる（手足が体の前にあるとき、奥側の縁を少し暗くする）。端末に覚える */
  let dlv=1;try{const s0=localStorage.getItem('p3dlv');if(s0!==null&&DLV[+s0])dlv=+s0;}catch(_){}
  let sepOn=true;try{sepOn=localStorage.getItem('p3sep')!=='0';}catch(_){}
  const markers=new THREE.Group();scene.add(markers);
  const mkGeo=new THREE.SphereGeometry(1,12,8),mkMat=new THREE.MeshBasicMaterial({color:0x4c5fd5,depthTest:false,transparent:true,opacity:.85}),mkSel=new THREE.MeshBasicMaterial({color:0xff8a00,depthTest:false});
  /* 回す輪（赤・緑・青）。見える細い輪と、つかみやすい太い見えない輪 */
  /* 長押しで人物・物体ぜんたいを回すときのガイド（v112）：青い輪＝床の上で回る、赤い輪＝前後に傾く */
  const sgiz=new THREE.Group();sgiz.visible=false;scene.add(sgiz);
  const sgRing=c=>{const m=new THREE.Mesh(new THREE.TorusGeometry(1,.018,8,96),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95}));m.renderOrder=1002;sgiz.add(m);return m;};
  const sgY=sgRing(AXC[2]),sgT=sgRing(AXC[0]);
  /* 顔の向きの矢印（v115）。長さ1で作り、置くときに大きさを合わせる。先の見えない玉でつかみやすくする */
  const farr=new THREE.Group();farr.visible=false;scene.add(farr);
  {const mat=new THREE.MeshBasicMaterial({color:0xff8a00,depthTest:false,transparent:true,opacity:.95});
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.8,10),mat);sh.position.y=.4;const hd=new THREE.Mesh(new THREE.ConeGeometry(.06,.2,16),mat);hd.position.y=.9;
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));tip.position.y=1;
    sh.renderOrder=hd.renderOrder=tip.renderOrder=1003;farr.add(sh,hd,tip);}
  const farrHit=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({visible:false}));farrHit.position.y=1;farr.add(farrHit);
  const gizmo=new THREE.Group();gizmo.visible=false;scene.add(gizmo);const rings=[],hits=[];
  for(let k=0;k<3;k++){const r=new THREE.Mesh(new THREE.TorusGeometry(1,.035,8,64),new THREE.MeshBasicMaterial({color:AXC[k],depthTest:false,transparent:true,opacity:.95}));r.renderOrder=1000;gizmo.add(r);rings.push(r);
    const h=new THREE.Mesh(new THREE.TorusGeometry(1,.2,6,40),new THREE.MeshBasicMaterial({visible:false}));h.userData.k=k;r.add(h);hits.push(h);}
  /* 移動の矢印（v99）：人物・物体をダブルタップすると、X（赤）・Y（緑）・Z（青）の矢印が出る。矢印をなぞると、その向きに動く。
     矢印は画面の上でいつも同じくらいの大きさ（カメラからの距離に合わせて大きさを変える）。見えない太い棒でつかみやすくする */
  const mgiz=new THREE.Group();mgiz.visible=false;scene.add(mgiz);const ahits=[],AXV=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)];
  for(let k=0;k<3;k++){const g=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:AXC[k],depthTest:false,transparent:true,opacity:.95});
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.78,10),mat);sh.position.y=.39;const hd=new THREE.Mesh(new THREE.ConeGeometry(.075,.22,16),mat);hd.position.y=.89;sh.renderOrder=hd.renderOrder=1001;
    const ht=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,1.1,8),new THREE.MeshBasicMaterial({visible:false}));ht.position.y=.55;ht.userData.k=k;
    g.add(sh,hd,ht);g.quaternion.setFromUnitVectors(AXV[1],AXV[k]);mgiz.add(g);ahits.push(ht);}
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));ball.renderOrder=1001;mgiz.add(ball);
  /* 選んだ物体のオレンジの枠 */
  const obox=new THREE.BoxHelper(undefined,0xff8a00);obox.visible=false;obox.material.depthTest=false;obox.renderOrder=998;scene.add(obox);
  const S={figs:[],cur:0,sel:null,ax:0,depthView:false,undo:[],redo:[],meta:null,objs:[],osel:null,oax:1,mv:null,hlink:true,spinG:null};/* hlink：頭と首の連動（v112）。spinG：長押しで回している相手（ガイドの輪） *//* mv：移動の矢印を出している相手 {t:'fig'|'obj',i} *//* oax：物体の －5°・＋5° で回す軸（0 X・1 Y・2 Z） */el.__p3=S;/* 確かめるとき用 */
  const F=()=>S.figs[S.cur];
  let raf=0;const draw=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;render();});};
  const size=()=>{const w=stage.clientWidth,h=Math.round(w*OH/OW);const mh=Math.max(240,Math.round(window.innerHeight*.5));const ww=h>mh?Math.round(mh*OW/OH):w,hh=Math.min(h,mh);
    cv.style.width=ww+'px';cv.style.height=hh+'px';renderer.setSize(ww,hh,false);cam.aspect=OW/OH;cam.updateProjectionMatrix();
    /* 3Dの画面は、いつもいちばん上の帯のすぐ下に止める（下のメニューを操作しながら、画面の変わり方を見られる。v101） */
    stage.style.top=$('.p3top').offsetHeight+'px';draw();refApply();};
  /* 下絵を canvas の背景に出す（白い面の上に画像、その上に「濃さ」の分だけ白をかぶせる） */
  function refApply(){
    const has=!!REF.url;$('.p3rset').hidden=!has;$('.p3rof').hidden=!has;$('.p3refb').classList.toggle('on',has);
    for(const k of['op','sc','x','y']){const r=el.querySelector(`[data-rk="${k}"]`),n=el.querySelector(`[data-rn="${k}"]`);if(r&&document.activeElement!==r)r.value=REF[k];if(n&&document.activeElement!==n)n.value=REF[k];}
    $('.p3rfl').checked=REF.flip;
    const c=cv.style;if(!has){c.backgroundImage=c.backgroundSize=c.backgroundPosition=c.backgroundRepeat=c.backgroundColor='';return;}
    const W=cv.clientWidth,H=cv.clientHeight;if(!W||!H||!REF.w)return;
    const k=Math.min(W/REF.w,H/REF.h)*REF.sc/100,iw=REF.w*k,ih=REF.h*k,px=(W-iw)/2+REF.x*W/100,py=(H-ih)/2-REF.y*H/100,a=(1-REF.op/100).toFixed(2);
    c.backgroundColor='#fff';c.backgroundRepeat='no-repeat';
    c.backgroundImage=`linear-gradient(rgba(255,255,255,${a}),rgba(255,255,255,${a})),url("${REF.flip?REF.urlF:REF.url}")`;
    c.backgroundSize=`100% 100%,${iw}px ${ih}px`;c.backgroundPosition=`0 0,${px}px ${py}px`;
  }
  /* 画像（Blob）を下絵にする。左右反転のものも作っておく */
  const refLoad=blob=>new Promise(res=>{const u=URL.createObjectURL(blob),im=new Image();
    im.onload=()=>{const c2=document.createElement('canvas');c2.width=im.naturalWidth;c2.height=im.naturalHeight;const g=c2.getContext('2d');g.translate(c2.width,0);g.scale(-1,1);g.drawImage(im,0,0);
      c2.toBlob(b=>{if(REF.url)URL.revokeObjectURL(REF.url);if(REF.urlF&&REF.urlF!==REF.url)URL.revokeObjectURL(REF.urlF);
        Object.assign(REF,{url:u,urlF:b?URL.createObjectURL(b):u,w:im.naturalWidth,h:im.naturalHeight});$('.p3ref').hidden=false;$('.p3rpb').hidden=true;refApply();toast3('下絵を出しました');res(true);},'image/png');};
    im.onerror=()=>{URL.revokeObjectURL(u);toast3('この画像は読み込めませんでした');res(false);};im.src=u;});
  const imgOf=dt=>[...((dt&&dt.items)||[])].filter(i=>i.kind==='file'&&/^image\//.test(i.type)).map(i=>i.getAsFile()).filter(Boolean)[0];
  /* 3Dの画面を開いている間の貼り付け（PC の Ctrl＋V・下の枠への貼り付け）は、下絵に使う（シーンの画像には入れない） */
  const onPaste=e=>{if(!document.body.contains(el))return;const f=imgOf(e.clipboardData);if(!f)return;e.preventDefault();e.stopImmediatePropagation();refLoad(f);};
  window.addEventListener('paste',onPaste,true);

  /* 前と背中の色（v123）：前 FC（明るいうすいオレンジ）、背中 BC（暗い青）。白黒の画面でも分かれるよう、明るさの差を大きくした。面の向きが横に近い所は、なだらかに混ぜる */
  const FC=new THREE.Color(0xf6dcc4),BC=new THREE.Color(0x34507a);
  const paintFB=f=>{const n=V(),c=new THREE.Color(),nm=new THREE.Matrix3();for(const m of f.meshes){const g=m.geometry,N=g.attributes.normal;if(!N)continue;
      nm.getNormalMatrix(m.matrixWorld);const a=new Float32Array(N.count*3);
      for(let i=0;i<N.count;i++){n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();let t=(n.dot(f.frame.fw)+.3)/.6;t=Math.max(0,Math.min(1,t));t=t*t*(3-2*t);
        c.copy(BC).lerp(FC,t);a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}
      g.setAttribute('color',new THREE.BufferAttribute(a,3));m.material.vertexColors=true;m.material.color.set(0xffffff);m.material.needsUpdate=true;}};
  /* 人物の体（骨で曲げる形）に、ねじれても細くならない曲げ方をつなぐ（v124）。描く直前に、その人物の P（St の世界の行列）を入れる。
     深度を測るとき（linMat を全部に使う）は、人物の体だけ dqK を入れ、描いたら 0 に戻す（物体の glb はふつうの曲げ方） */
  const dqHook=(f,m)=>{const d={P:new THREE.Matrix4(),Pi:new THREE.Matrix4()};m.material.userData.dq=d;
    m.material.onBeforeCompile=sh=>{sh.uniforms.dqP={value:d.P};sh.uniforms.dqPi={value:d.Pi};sh.uniforms.dqK=DQKU;sh.vertexShader=dqShader(sh.vertexShader);};
    m.onBeforeRender=(r,sc,c,g,mat)=>{let u=mat.userData.dq;if(mat===linMat){u={P:linMat.uniforms.dqP.value,Pi:linMat.uniforms.dqPi.value};linMat.uniforms.dqK.value=DQKU.value;}if(!u)return;
      u.P.copy(f.St.matrixWorld);u.Pi.copy(u.P).invert();mat.uniformsNeedUpdate=true;};
    m.onAfterRender=(r,sc,c,g,mat)=>{if(mat===linMat){linMat.uniforms.dqK.value=0;linMat.uniformsNeedUpdate=true;}};};
  /* ===== 人形を1体作る ===== */
  async function makeFig(model){const g=await loadModel(model);const obj=cloneSkel(g.scene);const G=new THREE.Group();
    /* St：体の伸縮（v102）の行列を入れる入れ物。G（位置・大きさ）→ St（伸縮）→ 人形 */
    const St=new THREE.Group();St.matrixAutoUpdate=false;G.add(St);St.add(obj);
    const f={model,G,St,obj,bones:{},rest:{},info:{},ang:{},pos:[0,0,0],yaw:0,tilt:0,scale:1,meshes:[],marks:{},tags:'',body:{}};/* tags：この人物のプロンプトのタグ（v98）。body：体型（v105） */
    obj.traverse(n=>{if(n.isBone){f.bones[n.name]=n;f.rest[n.name]=n.quaternion.clone();}if(n.isMesh){n.frustumCulled=false;n.material=new THREE.MeshStandardMaterial({color:0xcfcfcf,roughness:.75});if(n.isSkinnedMesh)f.meshes.push(n);}});
    G.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(obj);f.height=bb.max.y-bb.min.y||1.7;f.ctr=bb.getCenter(new THREE.Vector3());/* 体の真ん中（回る中心の高さに使う） */
    /* 体の向き（前 fw・左 lf・上 up）：足首→つま先を前にする */
    const wp=n=>f.bones[n].getWorldPosition(V());const up=new THREE.Vector3(0,1,0);
    const fw=wp('ball_l').sub(wp('foot_l')).add(wp('ball_r').sub(wp('foot_r')));fw.y=0;fw.normalize();const lf=new THREE.Vector3().crossVectors(up,fw).normalize();f.frame={fw,lf,up};
    paintFB(f);/* 前と背中の色（v123） */
    for(const m of f.meshes)dqHook(f,m);/* ねじれても細くならない（v124） */
    if(f.bones.Head){const qh=f.bones.Head.getWorldQuaternion(Q()).invert();f.faceL=fw.clone().applyQuaternion(qh);f.faceUpL=up.clone().applyQuaternion(qh);}/* 顔の前・上（頭の骨の中の向き。v115） */
    for(const sd of['l','r'])if(f.bones['foot_'+sd]&&f.bones['ball_'+sd])f['footL_'+sd]=wp('ball_'+sd).sub(wp('foot_'+sd)).normalize().applyQuaternion(f.bones['foot_'+sd].getWorldQuaternion(Q()).invert());/* 足先の向き（足首の骨の中。v121） */
    for(const sd of['l','r'])if(f.bones['hand_'+sd]&&f.bones['middle_01_'+sd])f['handL_'+sd]=wp('middle_01_'+sd).sub(wp('hand_'+sd)).normalize().applyQuaternion(f.bones['hand_'+sd].getWorldQuaternion(Q()).invert());/* 指の向き（手首の骨の中。v116） */
    /* 関節ごとに、前後・左右の軸（親の骨の中の向き）と、ひねりの軸（自分の骨の中の向き）を決める */
    for(const[b,,kind]of JOINTS){const bone=f.bones[b];if(!bone)continue;const s=/_r$/.test(b)?-1:1;
      const pq=bone.parent.getWorldQuaternion(Q()).invert();
      /* 二の腕は、腕を下ろした形（T の形から 80° 下げた形）を 0° にして、前後は前へ振る向き、左右は横へ広げる向きにする（dn） */
      const ua=/^upperarm_/.test(b);
      let pW,rW;if(kind==='torso'){pW=lf.clone();rW=fw.clone().negate();}else if(kind==='arm'&&!ua){pW=up.clone().multiplyScalar(-s);rW=fw.clone().multiplyScalar(s);}else{pW=lf.clone().negate();rW=fw.clone().multiplyScalar(s);}
      const ch=CHILD[b]&&f.bones[CHILD[b]];const tL=ch?ch.position.clone().normalize().multiplyScalar(s):new THREE.Vector3(0,1,0);
      f.info[b]={pL:pW.applyQuaternion(pq).normalize(),rL:rW.applyQuaternion(pq).normalize(),tL,lim:limOf(b),dn:ua?-80:0};f.ang[b]=[0,0,0];}
    for(const[b]of JOINTS)if(f.bones[b]){const m=new THREE.Mesh(mkGeo,mkMat);m.renderOrder=999;f.marks[b]=m;markers.add(m);}
    /* 体の伸縮（v100、v102 で作り直し）：scl=[横幅,高さ,厚み]。
       体の向き（左 lf・上 up・前 fw）の3つの軸に沿って、腰を中心に、ポーズを付けたあとの体ぜんぶを伸び縮みさせる。
       腰を回したときは、その回った分だけ軸も回す（体を横に向けても「厚み」は体の前後）。
       v100 は腰の骨の大きさを変えていたが、骨の軸が体の向きと少しずれているため、厚みが斜めに足されていた */
    f.scl=[1,1,1];f.Rbase=new THREE.Matrix4().makeBasis(lf,up,fw);
    if(f.bones.pelvis)f.pqRestInv=f.bones.pelvis.getWorldQuaternion(Q()).invert();
    return f;}
  const applyBone=(f,b)=>{const I=f.info[b],a=f.ang[b],bone=f.bones[b];if(!I||!bone)return;
    const qp=Q().setFromAxisAngle(I.pL,a[0]*D2R),qr=Q().setFromAxisAngle(I.rL,a[1]*D2R),qt=Q().setFromAxisAngle(I.tL,a[2]*D2R);
    bone.quaternion.copy(qp).multiply(qr);if(I.dn)bone.quaternion.multiply(Q().setFromAxisAngle(I.rL,I.dn*D2R));bone.quaternion.multiply(f.rest[b]).multiply(qt);};
  /* 姿勢・位置・大きさを当てる（骨の行列も今の姿勢にする。しないと体の形の計算が1回遅れる） */
  const pose=f=>{for(const b in f.info)applyBone(f,b);
    {const R=Q().setFromAxisAngle(f.frame.up,(f.yaw||0)*D2R).multiply(Q().setFromAxisAngle(f.frame.lf,(f.tilt||0)*D2R)),c=new THREE.Vector3(0,f.ctr.y*f.scale,0);
      f.G.quaternion.copy(R);f.G.position.set(f.pos[0],f.pos[1],f.pos[2]).add(c).sub(c.clone().applyQuaternion(R));}/* 向き・傾き（v110・v111）。体の真ん中の高さを中心に回す */
    f.G.scale.setScalar(f.scale);f.St.matrix.identity();
    if(f.pqRestInv&&f.scl.some(v=>v!==1)){
      /* まず伸縮なしで姿勢を出し、腰の位置（G の中）と、休めの姿勢から腰がどれだけ回ったか（dq）を調べる */
      f.G.updateMatrixWorld(true);const pv=f.bones.pelvis,pl=f.G.worldToLocal(pv.getWorldPosition(V())),dq=pv.getWorldQuaternion(Q()).multiply(f.pqRestInv);
      /* 伸縮の行列 ＝ 腰へ移す × 体の軸に回す × 伸縮 × 体の軸から戻す × 腰から戻す */
      const R=new THREE.Matrix4().makeRotationFromQuaternion(dq).multiply(f.Rbase),Rt=R.clone().transpose();
      f.St.matrix.makeTranslation(pl.x,pl.y,pl.z).multiply(R).multiply(new THREE.Matrix4().makeScale(f.scl[0],f.scl[1],f.scl[2])).multiply(Rt).multiply(new THREE.Matrix4().makeTranslation(-pl.x,-pl.y,-pl.z));}
    f.St.matrixWorldNeedsUpdate=true;f.G.updateMatrixWorld(true);for(const m of f.meshes)m.skeleton.update();};
  /* ===== 体型（v105） =====
     prepBody：はじめて体型を変えるときに1回だけ。休めの姿勢（位置・大きさ・伸縮なし）で、
       ・体の形（頂点）を世界の座標で覚える（P）。形は人物ごとに別にする（同じ人形の人物と形を分け合わない）
       ・骨のもとの位置（p：親の中、h：世界）を覚える
       ・胸・お尻・おなかのふくらみの中心を、体の形から探す（bumps） */
  const prepBody=f=>{f.B0={};for(const n in f.bones){const b=f.bones[n];f.B0[n]={p:b.position.clone(),h:b.getWorldPosition(V())};}
    f.mesh0=f.meshes.map(m=>{m.geometry=m.geometry.clone();m.skeleton.boneInverses=m.skeleton.boneInverses.map(x=>x.clone());
      const n=m.geometry.attributes.position.count,P=new Float32Array(n*3),v=V();
      for(let i=0;i<n;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;}
      return{m,P,names:m.skeleton.bones.map(b=>b.name)};});
    /* 骨ごとの決まり：BSEG（胴・手足）か、頭・手・足から先（まるごと大きく） */
    f.bseg={};f.obj.traverse(n=>{if(!n.isBone)return;let u=null;for(let a=n;a&&a.isBone;a=a.parent){if(a.name==='Head'){u='head';break;}if(/^hand_[lr]$/.test(a.name)){u='hand';break;}if(/^foot_[lr]$/.test(a.name)){u='foot';break;}}
      f.bseg[n.name]=u?{u}:BSEG[n.name]||BSEG[n.name.replace(/_[lr]$/,'')]||null;});
    /* ふくらみの中心：いちばん頂点の多い形（体）で、その部位の重みがある所のうち、いちばん前（お尻は後ろ）に出ている点 */
    const H=f.height,{fw,lf}=f.frame,hh=nm=>f.B0[nm]?f.B0[nm].h:null,d=f.mesh0.reduce((a,b)=>b.P.length>a.P.length?b:a);
    const g=d.m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=d.P.length/3,v=V();
    const wOf=(i,re)=>{let s=0;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w&&re.test(d.names[si.getComponent(i,k)]))s+=w;}return s;};
    const pick=(re,y0,y1,ref,side,dir)=>{let best=null,bv=-1e9;for(let i=0;i<n;i++){v.fromArray(d.P,i*3);if(v.y<y0||v.y>y1)continue;const lat=v.clone().sub(ref).dot(lf);
      if(side?lat*side<.02*H:Math.abs(lat)>.03*H)continue;if(wOf(i,re)<.5)continue;const s=v.dot(fw)*dir;if(s>bv){bv=s;best=v.clone();}}return best;};
    /* sag：大きくしたときに下へたれる強さ（R に対する割合。1.0 大きくするごと）。U：体の上（休めの姿勢） */
    const SAG={bust:.45,butt:.3,belly:.38},U=f.frame.up.clone();
    f.bumps=[];const pair=(key,re,y0,y1,ref,dir,k,rmin,rmax,back)=>{const a=pick(re,y0,y1,ref,1,dir),b=pick(re,y0,y1,ref,-1,dir);if(!a||!b)return;
      const R=Math.max(rmin*H,Math.min(rmax*H,a.distanceTo(b)*k)),D=fw.clone().multiplyScalar(dir);
      f.bumps.push({key,re,R,D,U,Lf:lf.clone(),back,sag:SAG[key],p:[a,b],c:[a,b].map(p=>p.clone().addScaledVector(D,-R*back))});};
    /* p：表面のいちばん出た所（ここからの距離で効き方を弱める）、c：押し出す中心（体の中。p から R×back 奥） */
    if(hh('spine_02')&&hh('neck_01')&&hh('spine_03'))pair('bust',/^(spine_0[23]|clavicle_[lr])$/,hh('spine_02').y,hh('neck_01').y,hh('spine_03'),1,.62,.05,.09,.6);
    if(hh('thigh_l')&&hh('spine_01')&&hh('pelvis'))pair('butt',/^(pelvis|thigh_[lr])$/,hh('thigh_l').y-.1*H,hh('spine_01').y,hh('pelvis'),-1,.75,.06,.1,.6);
    if(hh('pelvis')&&hh('spine_02')){const c=pick(/^(spine_0[12]|pelvis)$/,hh('pelvis').y+.02*H,hh('spine_02').y,hh('pelvis'),0,1);
      /* おなか（v120）：胸の付け根の下（胸がなければ spine_02 の少し上）から、股の上まで。c：まん中の線のいちばん前の点（横の中心・前後の基準） */
      const bu=f.bumps.find(x=>x.key==='bust'),yTop=bu?bu.p[0].y-bu.R*.85:hh('spine_02').y+.02*H,yBot=hh('thigh_l')?hh('thigh_l').y+.02*H:hh('pelvis').y;
      if(c&&yTop>yBot+.05*H)f.bumps.push({key:'belly',re:/^(spine_0[12]|pelvis)$/,shape:1,c:[c.clone()],p:[c.clone()],R:.095*H,U,D:fw.clone(),L:lf.clone(),yTop,yBot,W:.11*H});}};
  /* 胸の形（v116）：重さで下にたれる釣り鐘の形。左右それぞれ、いちばん出ている所 p（休めの姿勢）のまわりの楕円の範囲で、前へ押し出す。
       u：p からの上下（R が 1）、l：外への横、x：押し出しの高さ（0〜1）。上の坂はなだらか（u が上ほど小さく）、下は丸く張る。
       いちばん出る所 ua は、大きいほど下がる。下側は大きいほど下へも動かす（たれ）。先は少し外へ向ける。小さくするときは、平らに寄せるだけ */
  /* おなか（v120）：t＝上の端 0〜下の端 1。山の形 sin(π t^1.25)^0.9（ふっくら丸く、いちばん出る所は t≈0.57） */
  const bellyShape=(b,v,q,s)=>{/* 骨の重みは使わない（頂点ごとにばらついて、一部だけ飛び出すため）。高さ・横・前の位置だけで決める */if(v.y>=b.yTop||v.y<=b.yBot)return;const t=(b.yTop-v.y)/(b.yTop-b.yBot),tt=Math.pow(t,1.25),x=Math.pow(Math.sin(Math.PI*tt),.9);
    q.subVectors(v,b.c[0]);const l=q.dot(b.L)/b.W;if(Math.abs(l)>=1)return;const lat=Math.pow(1-l*l,.8);
    /* 前の面より奥（背中側）は動かさない */
    const fr=Math.max(0,Math.min(1,(q.dot(b.D)+.06*b.R/.095*1)/(.05*b.R/.095)));if(fr<=0)return;
    const w=x*lat*fr,A=(s>=1?.7:.6)*(s-1)*b.R;if(w<=0)return;
    v.addScaledVector(b.D,A*w).addScaledVector(b.L,l*A*.25*w);};
  const bustShape=(b,v,q,s,wr)=>{const R=b.R,ov=Math.max(0,s-1),mid=b.p[0].clone().add(b.p[1]).multiplyScalar(.5),ax=new THREE.Vector3().crossVectors(b.D,b.U).normalize();
    for(let j=0;j<2;j++){const pk=b.p[j];q.subVectors(v,pk);const u=q.dot(b.U)/R,side=Math.sign(pk.clone().sub(mid).dot(b.Lf))||1,l=q.dot(b.Lf)*side/R;
      /* 付け根の範囲（楕円）：上は鎖骨の下まで、下は付け根の線（体との境）まで。その下の肋骨は動かさない。外は脇の近くまで、内は谷間まで */
      const top=1.25,bot=-.8,lout=1.25,lin=.85,un=u>=0?u/top:u/-bot,ln=l>=0?l/lout:l/-lin,r=Math.sqrt(un*un+ln*ln);if(r>=1)continue;
      /* 前の面より奥（背中側）は動かさない */
      const fr=Math.max(0,Math.min(1,(q.dot(b.D)/R+.55)/.35));if(fr<=0)continue;
      /* 真ん中は平らに同じだけ（胸ぜんたいがそのまま大きくなる）、縁だけなめらかに 0 へ */
      const e=Math.max(0,Math.min(1,(r-.4)/.6)),m=(1-e*e*(3-2*e))*fr*wr;if(m<=0)continue;
      /* 体の中の中心 C から外へ広げる（前だけでなく、上下・左右にも）。上へは控えめ（上はなだらかな坂のまま） */
      const C=pk.clone().addScaledVector(b.D,-R*.75).addScaledVector(b.U,-R*.1).addScaledVector(b.Lf,side*R*.1);
      q.subVectors(v,C);const up=q.dot(b.U);if(up>0)q.addScaledVector(b.U,-up*.6);
      /* 釣り鐘：下ほど大きく広げる（上は控えめ、下はたっぷり）。大きくすると、外へも少し広がる */
      const low=Math.max(0,Math.min(1,.5-u*.45)),bell=s>=1?.5+.8*low:1;
      v.addScaledVector(q,(s>=1?.8:.6)*(s-1)*m*bell);
      if(ov>0)v.addScaledVector(b.Lf,side*R*.22*ov*m*(.35+.65*low));
      /* たれ：付け根の上（体の中）を中心に下へ回す。下側ほど強く、下がふくらんで付け根の線にかかる */
      if(ov>0){const pv=pk.clone().addScaledVector(b.U,R*.8).addScaledVector(b.D,-R*.5);
        const th=Math.min(.6,.3*ov*(1+.3*Math.max(0,s-1.6)))*m*(.4+.6*low);
        q.subVectors(v,pv).applyAxisAngle(ax,-th);v.copy(pv).add(q);}}};
  /* 骨1本の伸び縮みの行列（休めの姿勢の世界の座標で、骨のもとの位置 h0 を中心に）。B：体型（ふつうのキーは 1） */
  const segMat=(f,nm,B)=>{const sg=f.bseg[nm],h0=f.B0[nm].h,M=new THREE.Matrix4();if(!sg)return M;
    const val=k=>Array.isArray(k)?k.reduce((a,x)=>a+val(x),0)/k.length:k?(B[k]||1):1;
    const toH=new THREE.Matrix4().makeTranslation(h0.x,h0.y,h0.z),fromH=new THREE.Matrix4().makeTranslation(-h0.x,-h0.y,-h0.z);
    if(sg.u){const s=val(sg.u);return toH.multiply(new THREE.Matrix4().makeScale(s,s,s)).multiply(fromH);}
    const cn=CHILD[nm]||BCHILD[nm],ch=cn&&f.B0[cn];let a;
    if(ch)a=ch.h.clone().sub(h0);else{const c=f.bones[nm].children.find(x=>x.isBone&&f.B0[x.name]);a=c?f.B0[c.name].h.clone().sub(h0):f.frame.up.clone();}
    if(a.lengthSq()<1e-10)a=f.frame.up.clone();a.normalize();
    let dd=f.frame.fw.clone().addScaledVector(a,-f.frame.fw.dot(a));if(dd.length()<.3)dd=f.frame.up.clone().addScaledVector(a,-f.frame.up.dot(a));dd.normalize();
    const ww=new THREE.Vector3().crossVectors(a,dd).normalize(),all=B.all||1,allD=B.allD||1;
    const sa=val(sg.l),W=val(sg.w),Dp=val(sg.d),sw=W*all,sd=(sg.t?Dp:W*Dp)*all*allD;
    const R=new THREE.Matrix4().makeBasis(a,ww,dd),Rt=R.clone().transpose();
    return toH.multiply(R).multiply(new THREE.Matrix4().makeScale(sa,sw,sd)).multiply(Rt).multiply(fromH);};
  /* 体型を当てる：休めの姿勢に戻し、骨を親から順に伸び縮みさせた先へ動かし、体の形を骨の重みで混ぜて作り直す。
     そのあと、今の骨の位置を「休めの形」として覚え直す（calculateInverses）。姿勢・位置は呼んだ側が pose(f) で付け直す */
  const applyBody=f=>{const B=bodyClean(f.body);f.body=B;if(!f.B0&&!Object.keys(B).length)return;
    f.G.position.set(0,0,0);f.G.rotation.set(0,0,0);f.G.scale.setScalar(1);f.St.matrix.identity();f.St.matrixWorldNeedsUpdate=true;
    for(const n in f.bones)f.bones[n].quaternion.copy(f.rest[n]);if(f.B0)for(const n in f.bones)f.bones[n].position.copy(f.B0[n].p);
    f.G.updateMatrixWorld(true);if(!f.B0)prepBody(f);
    const M={},I=new THREE.Matrix4();
    f.obj.traverse(n=>{if(!n.isBone||!f.B0[n.name])return;const h0=f.B0[n.name].h,pm=n.parent&&n.parent.isBone?M[n.parent.name]:null,h1=pm?h0.clone().applyMatrix4(pm):h0.clone();
      M[n.name]=new THREE.Matrix4().makeTranslation(h1.x-h0.x,h1.y-h0.y,h1.z-h0.z).multiply(segMat(f,n.name,B));
      if(pm){n.position.copy(n.parent.worldToLocal(h1.clone()));n.updateMatrixWorld(true);}});
    const bumps=(f.bumps||[]).filter(b=>B[b.key]&&B[b.key]!==1);let lo=1e9,hi=-1e9;
    for(const d of f.mesh0){const m=d.m,g=m.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,inv=m.matrixWorld.clone().invert();
      const Ms=d.names.map(nm=>M[nm]||I),v=V(),t=V(),acc=V(),q=V(),n=pa.count;
      for(let i=0;i<n;i++){v.fromArray(d.P,i*3);
        /* ふくらみ：中心から外へ押し出す（小さくするときは中心へ寄せる）。その部位の重みと、前（お尻は後ろ）側だけに効かせる */
        for(const b of bumps){if(b.shape){bellyShape(b,v,q,B[b.key]);continue;}/* おなか（v120）は位置だけで決める */let wr=0;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w&&b.re.test(d.names[si.getComponent(i,k)]))wr+=w;}if(wr<=0)continue;
          /* 重さ（v105）：効く範囲は上下に少し長いだ円。上の半分はなだらか（押し出しを弱く）、下の半分は重みでふくらみ（押し出しを強く）、
             前に出ている所ほど下へたれる（大きいほど強く）。付け根（体の壁）はあまり動かさない。小さくするときは、たれさせない */
          const s=B[b.key],R2=b.R*b.R,ov=Math.max(0,s-1);
          /* おなか（v107）：前と横へだけふくらませる（上下には伸ばさない）。だ円の範囲で、ふくらみの中心は大きいほど少し下へ（下腹の重み）。
             上はみぞおちへなだらかに、下は股の上（yb）でなめらかに 0 にして、下腹が段になったり、股の前が飛び出したりしないようにする */
          if(b.shape){bellyShape(b,v,q,s);continue;}
          if(b.L){const pk=b.p[0],c=b.c[0];q.subVectors(v,pk);const tv=q.dot(b.U)/b.R,tl=q.dot(b.L)/(b.R*1.3),tc=-.1-.18*ov,
              rv=(tv-tc)/(tv>tc?1.15:.85),r2=tl*tl+rv*rv;if(r2>=1)continue;
            const bt=Math.max(0,Math.min(1,(v.y-b.yb)/b.band)),bot=bt*bt*(3-2*bt);if(bot<=0)continue;
            q.subVectors(v,c);const fr=Math.max(0,Math.min(1,(q.dot(b.D)/b.R+.1)/.4));q.addScaledVector(b.U,-q.dot(b.U));
            v.addScaledVector(q,(s-1)*(1-r2)**2*fr*wr*bot);continue;}
          if(b.key==='bust'){bustShape(b,v,q,s,wr);continue;}
          b.c.forEach((c,j)=>{q.subVectors(v,b.p[j]);const uu=q.dot(b.U),d2=q.lengthSq()-uu*uu*.28;if(d2>=R2)return;
            const t=Math.max(-1,Math.min(1,uu/b.R));q.subVectors(v,c);
            const fl=(1-d2/R2)**2,fr=Math.max(0,Math.min(1,(q.dot(b.D)/b.R+.1)/.4)),ob=1-.45*Math.max(t,0)+.6*Math.max(-t,0)*(1+t);
            const out=Math.max(0,Math.min(1.3,q.dot(b.D)/(b.R*(b.back||.6)))),sg=ov*(1+.35*Math.max(0,s-1.5))*(b.sag||0)*b.R*fl*wr*out*Math.max(.3,Math.min(1,.75-.5*t));
            v.addScaledVector(q,(s-1)*fl*fr*wr*ob);if(sg>0)v.addScaledVector(b.U,-sg);});}
        acc.set(0,0,0);let ws=0;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;t.copy(v).applyMatrix4(Ms[si.getComponent(i,k)]);acc.addScaledVector(t,w);ws+=w;}
        if(ws>0)acc.multiplyScalar(1/ws);else acc.copy(v);if(acc.y<lo)lo=acc.y;if(acc.y>hi)hi=acc.y;acc.applyMatrix4(inv);pa.setXYZ(i,acc.x,acc.y,acc.z);}
      pa.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox();m.boundingSphere=null;m.boundingBox=null;
      m.skeleton.calculateInverses();m.bindMatrix.copy(m.matrixWorld);m.bindMatrixInverse.copy(inv);}
    if(hi>lo)f.height=hi-lo;};
  /* ===== 物体（glb）を1つ作る。d={id,name,pos,rot,scl}。中心を位置の点にする（inner の中で中心を原点へ） ===== */
  async function makeObj(d){const g=await loadObj(d.id);const raw=cloneSkel(g.scene);
    raw.traverse(n=>{if(n.isMesh)n.frustumCulled=false;});raw.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(raw),sz=bb.isEmpty()?new THREE.Vector3(1,1,1):bb.getSize(V()),c=bb.isEmpty()?V():bb.getCenter(V());
    const mx=Math.max(sz.x,sz.y,sz.z)||1,k=(mx>20||mx<.02)?1/mx:1;
    raw.position.sub(c);const inner=new THREE.Group();inner.add(raw);inner.scale.setScalar(k);const G=new THREE.Group();G.add(inner);
    const v3=(a,z)=>Array.isArray(a)&&a.length===3?a.map(Number):[z,z,z];
    const o={id:d.id,name:d.name||'物体',G,size:sz.clone().multiplyScalar(k),fit:k!==1,pos:v3(d.pos,0),rot:v3(d.rot,0),scl:v3(d.scl,1)};
    o.att=attOf(d.att,d._fb||0);if(o.att){o._wp=o.pos.slice();o._wr=o.rot.slice();}/* 付け方（骨の中の位置・向き）が先に効くように */
    return o;}
  /* ===== 体に付けた物体（v106） =====
     o.att={fig:人物, b:骨, lp:骨の中の位置（人物の大きさ 1 のとき）, lq:骨の中の向き}。保存は {f:人物の番号, b, p:[x,y,z], q:[x,y,z,w]}。
     毎回、骨の今の位置・向きから物体の位置・角度（o.pos・o.rot）を出す。o.pos・o.rot が前に出した値と違うとき（矢印・輪・数字で動かしたとき）は、
     動かしたあとの位置・向きから、付け方を作り直す（どの動かし方でも、そのまま使える） */
  const attOf=(a,fb)=>{if(!a||!ATTN[a.b])return null;const fig=S.figs[(fb||0)+(+a.f||0)];if(!fig||!fig.bones[a.b])return null;
    return{fig,b:a.b,lp:Array.isArray(a.p)?V().fromArray(a.p.map(Number)):null,lq:Array.isArray(a.q)?Q().fromArray(a.q.map(Number)).normalize():null};};
  const attData=o=>{const a=o.att;if(!a||!a.lp||!S.figs.includes(a.fig))return null;return{f:S.figs.indexOf(a.fig),b:a.b,p:a.lp.toArray().map(r4),q:a.lq.toArray().map(v=>+v.toFixed(5))};};
  const boneTR=(f,b)=>{const bn=f.bones[b];if(!bn)return null;bn.updateWorldMatrix(true,false);const p=V(),q=Q(),s=V();bn.matrixWorld.decompose(p,q,s);return{p,q,s:(Math.abs(s.x)+Math.abs(s.y)+Math.abs(s.z))/3||1};};
  const attSync=o=>{const a=o.att;if(!a)return;if(!S.figs.includes(a.fig)){o.att=null;return;}const T=boneTR(a.fig,a.b);if(!T){o.att=null;return;}
    const same=a.lp&&a.lq&&o._wp&&o._wr&&o.pos.every((v,i)=>v===o._wp[i])&&o.rot.every((v,i)=>v===o._wr[i]);
    if(!same){const wq=Q().setFromEuler(new THREE.Euler(o.rot[0]*D2R,o.rot[1]*D2R,o.rot[2]*D2R,'XYZ')),iq=T.q.clone().invert();
      a.lp=V().fromArray(o.pos).sub(T.p).applyQuaternion(iq).multiplyScalar(1/T.s);a.lq=iq.multiply(wq);}
    const wp=a.lp.clone().multiplyScalar(T.s).applyQuaternion(T.q).add(T.p),e=new THREE.Euler().setFromQuaternion(T.q.clone().multiply(a.lq),'XYZ');
    o.pos=[wp.x,wp.y,wp.z];o.rot=[e.x/D2R,e.y/D2R,e.z/D2R];o._wp=o.pos.slice();o._wr=o.rot.slice();};
  const poseObj=o=>{attSync(o);o.G.position.fromArray(o.pos);o.G.rotation.set(o.rot[0]*D2R,o.rot[1]*D2R,o.rot[2]*D2R);o.G.scale.fromArray(o.scl.map(v=>v||.001));o.G.updateMatrixWorld(true);};
  const objGround=o=>{poseObj(o);const b=new THREE.Box3().setFromObject(o.G);if(!b.isEmpty())o.pos[1]=r4(o.pos[1]-b.min.y);};
  const O=()=>S.osel==null?null:S.objs[S.osel]||null;
  const removeObj=o=>scene.remove(o.G);
  /* 物体を丸ごと入れかえる（見つからない glb は飛ばす） */
  const setObjs=async list=>{for(const o of S.objs)removeObj(o);S.objs=[];S.osel=null;let miss=0;
    for(const d of list||[]){try{const o=await makeObj(d);scene.add(o.G);S.objs.push(o);}catch(e){miss++;}}
    if(miss)toast3(miss+'個の物体が見つかりませんでした（この端末に取り込まれていない glb です）');drawObjs();};
  /* 戻すとき：同じ物体の並びなら数字だけ写す */
  const syncObjs=async(list,osel)=>{list=list||[];const same=list.length===S.objs.length&&list.every((d,i)=>d.id===S.objs[i].id);
    if(!same)await setObjs(list);else list.forEach((d,i)=>{const o=S.objs[i];o.pos=d.pos.slice();o.rot=d.rot.slice();o.scl=d.scl.slice();o.att=attOf(d.att,0);if(o.att){o._wp=o.pos.slice();o._wr=o.rot.slice();}});
    S.osel=osel!=null&&S.objs[osel]?osel:null;drawObjs();};
  const objData=o=>{const a=attData(o);return{id:o.id,name:o.name,pos:o.pos.map(r4),rot:o.rot.map(v=>Math.round(v*10)/10),scl:o.scl.map(v=>+v.toFixed(3)),...(a?{att:a}:{})};};
  const eachV=(f,step,fn)=>{const v=V();for(const m of f.meshes){const n=m.geometry.attributes.position.count;for(let i=0;i<n;i+=step){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);fn(v);}}};
  /* 地面につける：体のいちばん低い所を床（高さ0）に */
  /* 傾きを t にして、腰の左右・奥の場所は前と同じに保ち、体のいちばん低い所を地面につける（v214） */
  const tiltKeepHip=(f,t)=>{const hp=()=>{pose(f);f.G.updateMatrixWorld(true);return f.bones.pelvis?f.bones.pelvis.getWorldPosition(V()):f.G.position.clone();};
    const p0=hp();f.tilt=t;const p1=hp();f.pos[0]=+(f.pos[0]+p0.x-p1.x).toFixed(4);f.pos[2]=+(f.pos[2]+p0.z-p1.z).toFixed(4);toGround(f);};
  const toGround=f=>{pose(f);let lo=1e9;eachV(f,3,v=>{if(v.y<lo)lo=v.y;});if(lo<1e8)f.pos[1]=+(f.pos[1]-lo).toFixed(4);};
  /* figs を渡さないときは、人物ぜんぶと物体ぜんぶ（深度の範囲）。渡したときは、その人物だけ（カメラの向け先・最初からあるポーズの絵） */
  const figBox=figs=>{const all=!figs;figs=figs||S.figs;const box=new THREE.Box3();for(const f of figs){pose(f);eachV(f,6,v=>box.expandByPoint(v));}
    if(all)for(const o of S.objs)if(o.G.visible){poseObj(o);box.expandByObject(o.G);}return box;};
  /* 輪の向き（今の姿勢での、前後・左右・ひねりの回る軸） */
  const axisW=(f,b,k)=>{const I=f.info[b],bone=f.bones[b],pq=bone.parent.getWorldQuaternion(Q());
    if(k===0)return I.pL.clone().applyQuaternion(pq).normalize();
    if(k===1)return I.rL.clone().applyQuaternion(Q().setFromAxisAngle(I.pL,f.ang[b][0]*D2R)).applyQuaternion(pq).normalize();
    return I.tL.clone().applyQuaternion(bone.getWorldQuaternion(Q())).normalize();};
  /* 角度が 0° のときの輪の向き（v123。制限なしのとき）。親の骨の中で決まるので、その関節をどう曲げても変わらない */
  const axisP=(f,b,k)=>{const I=f.info[b];if(k===0)return I.pL.clone();if(k===1)return I.rL.clone();
    const q=I.dn?Q().setFromAxisAngle(I.rL,I.dn*D2R):Q();return I.tL.clone().applyQuaternion(q.multiply(f.rest[b])).normalize();};
  const axisRest=(f,b,k)=>axisP(f,b,k).applyQuaternion(f.bones[b].parent.getWorldQuaternion(Q())).normalize();
  const placeMarkers=()=>{const f=F();for(const[i,g]of S.figs.entries())for(const[b]of JOINTS){const m=g.marks[b];if(!m)continue;m.visible=i===S.cur&&!S.depthView;if(!m.visible)continue;g.bones[b].getWorldPosition(m.position);const sc=g.height*g.scale*.018;m.scale.setScalar(b===S.sel?sc*1.5:sc);m.material=b===S.sel?mkSel:mkMat;}
    placeMove();placeSpin();placeFace();
    const z=new THREE.Vector3(0,0,1),jo=!!(f&&S.sel&&f.info[S.sel]),o=O();
    gizmo.visible=!S.depthView&&!S.mv&&!S.spinG&&(jo||!!o);/* 長押しで回している間は、関節・物体の輪を出さない */if(!gizmo.visible)return;
    if(jo){f.bones[S.sel].getWorldPosition(gizmo.position);gizmo.scale.setScalar(f.height*f.scale*(S.sel==='pelvis'?.16:.09));}
    else{/* 物体：中心に、物体より少し大きい輪 */poseObj(o);gizmo.position.copy(o.G.position);const s=o.size;
      gizmo.scale.setScalar(Math.max(.12,Math.max(s.x*Math.abs(o.scl[0]),s.y*Math.abs(o.scl[1]),s.z*Math.abs(o.scl[2]))*.62));}
    for(let k=0;k<3;k++)rings[k].quaternion.setFromUnitVectors(z,gAxis(k));gizmo.updateMatrixWorld(true);};
  /* 移動の矢印の相手：人物は腰の骨、物体は中心。相手がいなくなっていたら矢印をやめる */
  const mvTarget=()=>{const m=S.mv;if(!m)return null;if(m.t==='fig'){const f=S.figs[m.i];if(!f)return null;return{pos:f.pos,at:f.bones.pelvis?f.bones.pelvis.getWorldPosition(V()):f.G.position.clone()};}
    const o=S.objs[m.i];if(!o)return null;poseObj(o);return{pos:o.pos,at:o.G.position.clone()};};
  /* ガイドの輪を置く：人物は回る中心（足もとの真上の、体の真ん中の高さ）、物体は形の真ん中。輪の大きさは体・物体に合わせる */
  const sgBox=new THREE.Box3(),ZV=new THREE.Vector3(0,0,1);
  const placeSpin=()=>{const g=S.spinG;sgiz.visible=!!g&&!S.depthView;if(!sgiz.visible)return;let c,r,ax;
    if(g.t==='fig'){const f=S.figs[g.i];if(!f){sgiz.visible=false;return;}c=new THREE.Vector3(f.pos[0],f.pos[1]+f.ctr.y*f.scale,f.pos[2]);r=f.height*f.scale*.55;
      ax=f.frame.lf.clone().applyQuaternion(Q().setFromAxisAngle(f.frame.up,(f.yaw||0)*D2R));}
    else{const o=S.objs[g.i];if(!o){sgiz.visible=false;return;}sgBox.setFromObject(o.G);c=sgBox.getCenter(V());const sz=sgBox.getSize(V());r=Math.max(.2,Math.max(sz.x,sz.y,sz.z)*.6);
      ax=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0);}
    sgiz.position.copy(c);sgiz.scale.setScalar(r);
    sgY.quaternion.setFromUnitVectors(ZV,new THREE.Vector3(0,1,0));sgT.quaternion.setFromUnitVectors(ZV,ax.normalize());
    sgY.material.opacity=g.dir==='v'?.3:.95;sgT.material.opacity=g.dir==='h'?.3:.95;};
  /* 顔の向きの矢印を置く：頭の真ん中あたりから、顔の前の向きへ */
  const faceO=f=>{const h=f.bones.Head,q=h.getWorldQuaternion(Q());return h.getWorldPosition(V()).addScaledVector(f.faceUpL.clone().applyQuaternion(q),f.height*f.scale*.055);};
  const faceLen=f=>f.height*f.scale*.3;
  /* 矢印を出す相手：頭なら顔の前、手首なら指の向き。b：骨、L：骨の中の向き、O：矢印の根もと、len：長さ */
  const aimInfo=f=>{const b=S.sel;if(!f||!b)return null;if(b==='Head'&&f.faceL)return{b,L:f.faceL,O:faceO(f),len:faceLen(f)};
    const m=/^hand_([lr])$/.exec(b);if(m&&f['handL_'+m[1]])return{b,L:f['handL_'+m[1]],O:f.bones[b].getWorldPosition(V()),len:f.height*f.scale*.2};
    const n=/^foot_([lr])$/.exec(b);if(n&&f['footL_'+n[1]])return{b,L:f['footL_'+n[1]],O:f.bones[b].getWorldPosition(V()),len:f.height*f.scale*.2};return null;};
  const placeFace=()=>{const f=F(),ai=!S.depthView&&!S.spinG&&!S.mv?aimInfo(f):null;farr.visible=!!ai;if(!ai)return;
    const q=f.bones[ai.b].getWorldQuaternion(Q());farr.position.copy(ai.O);farr.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),ai.L.clone().applyQuaternion(q).normalize());farr.scale.setScalar(ai.len);};
  const placeMove=()=>{const t=mvTarget();if(S.mv&&!t)S.mv=null;mgiz.visible=!!(t&&!S.depthView);if(!mgiz.visible)return;
    mgiz.position.copy(t.at);mgiz.scale.setScalar(Math.max(.05,cam.position.distanceTo(t.at)*.16));mgiz.updateMatrixWorld(true);};
  const enterMove=tg=>{S.mv=tg;if(tg.t==='fig'){S.cur=tg.i;S.osel=null;selJoint(null);drawFigs();drawObjs();}else{S.osel=tg.i;selJoint(null);drawObjs();}
    toast3('矢印をなぞると、その向きに動きます（赤 左右・緑 上下・青 奥と手前）。何もない所をタップすると終わります');draw();};
  /* 輪の軸（関節を選んでいれば関節、そうでなければ選んでいる物体の X・Y・Z。物体の軸は物体といっしょに傾く） */
  const gAxis=k=>{const f=F();if(f&&S.sel&&f.info[S.sel])return S.nolim?axisRest(f,S.sel,k):axisW(f,S.sel,k);const o=O();
    return new THREE.Vector3(k===0?1:0,k===1?1:0,k===2?1:0).applyQuaternion(o?o.G.quaternion:Q()).normalize();};
  /* 物体を、自分の軸 k のまわりに deg 度回す（角度は X→Y→Z の順のオイラー角でしまう） */
  const objRot=(k,deg)=>{const o=O();if(!o)return;S.oax=k;poseObj(o);
    const q=o.G.quaternion.clone().multiply(Q().setFromAxisAngle(new THREE.Vector3(k===0?1:0,k===1?1:0,k===2?1:0),deg*D2R));
    const e=new THREE.Euler().setFromQuaternion(q,'XYZ');o.rot=[e.x,e.y,e.z].map(v=>{const d=Math.round(v/D2R*100)/100;return d===-180?180:(Object.is(d,-0)?0:d);});drawOAx();draw();};
  const render=()=>{if(!S.figs.length)return;for(const f of S.figs)pose(f);for(const o of S.objs)poseObj(o);scene.updateMatrixWorld(true);placeMarkers();
    const so=O();obox.visible=!!(so&&!S.depthView);if(obox.visible){obox.setFromObject(so.G);}
    grid.visible=!S.depthView;
    if(S.depthView)drawDepthView();
    else{cam.near=.05;cam.far=50;cam.updateProjectionMatrix();scene.overrideMaterial=null;renderer.setClearColor(0x000000,0);renderer.render(scene,cam);}
    drawPos();drawObjVals();};
  const poseAll=()=>{for(const f of S.figs)pose(f);for(const o of S.objs)poseObj(o);scene.updateMatrixWorld(true);};
  /* ===== 深度の画像の作り方（v99）=====
     1) カメラからの距離 z を測る（16bit。境目はぼかさない）。
     2) 明るさは 1/z（近いほど大きい。AI の深度の学習に使われた画像と同じ考え方）。いちばん近い所・遠い所の 0.5% ずつは外れ値として除いて、30〜255 に広げる。
     3) 重なりの境目：すぐ近く（1px・2px 以内）に 3cm 以上手前の所があれば、奥側を少し暗くする（手足と体がくっつかないように）。
     4) 2倍の大きさで作って縮める（輪郭がなめらかになる）。 */
  const rts={};const rtOf=(w,h)=>rts[w+'x'+h]||(rts[w+'x'+h]=new THREE.WebGLRenderTarget(w,h));
  const measure=(c,w,h,figs)=>{fitDepth(c,figs);linMat.uniforms.uN.value=c.near;linMat.uniforms.uF.value=c.far;
    const hid=[markers,gizmo,grid,obox,mgiz].map(o=>[o,o.visible]);hid.forEach(([o])=>o.visible=false);
    const rt=rtOf(w,h),oc=renderer.getClearColor(new THREE.Color()),oa=renderer.getClearAlpha();
    scene.overrideMaterial=linMat;renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(scene,c);
    const buf=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);renderer.setRenderTarget(null);scene.overrideMaterial=null;renderer.setClearColor(oc,oa);hid.forEach(([o,v])=>o.visible=v);
    const z=new Float32Array(w*h),N=c.near,FA=c.far;for(let i=0,j=0;i<z.length;i++,j+=4)if(buf[j+3])z[i]=N+((buf[j]+buf[j+1]/255)/255)*(FA-N);return z;};
  /* 縦横 R 画素の中のいちばん小さい値（横→縦の2回に分けて速くする） */
  const minF=(src,w,h,R)=>{const t=new Float32Array(w*h),o=new Float32Array(w*h);
    for(let y=0;y<h;y++){const b=y*w;for(let x=0;x<w;x++){let m=1e9;for(let k=Math.max(0,x-R),e=Math.min(w-1,x+R);k<=e;k++){const v=src[b+k];if(v<m)m=v;}t[b+x]=m;}}
    for(let x=0;x<w;x++)for(let y=0;y<h;y++){let m=1e9;for(let k=Math.max(0,y-R),e=Math.min(h-1,y+R);k<=e;k++){const v=t[k*w+x];if(v<m)m=v;}o[y*w+x]=m;}return o;};
  /* 距離 z から明るさ v を作る。ss は何倍で作ったか（境目の幅に使う） */
  /* v214：奥行きの明暗を強めた。1/z だけだと、手前の物（相手の体など）に明るさの幅を取られて、奥の人物の濃さの差が小さくなる。
     そこで 1/z（DEPTH_INV の割合）と、距離そのまま（手前→奥をまっすぐ 1→0）を混ぜ、いちばん暗い所を 30 → DEPTH_LO に下げた。
     前の見え方に戻すときは DEPTH_INV=1・DEPTH_LO=30 にする */
  /* v215：強さは DLV から選ぶ（inv：1/z の割合、lo：いちばん暗い所、g：1より大きいと中ほどから奥を暗く） */
  const shade=(z,w,h,ss)=>{const n=w*h,qs=[],zs=[];for(let i=0;i<n;i+=3)if(z[i]){qs.push(1/z[i]);zs.push(z[i]);}if(!qs.length)return null;qs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);
    const lo=qs[Math.floor(qs.length*.005)],hi=qs[Math.min(qs.length-1,Math.floor(qs.length*.995))],sp=Math.max(1e-6,hi-lo);
    const zn=zs[Math.floor(zs.length*.005)],zf=zs[Math.min(zs.length-1,Math.floor(zs.length*.995))],zsp=Math.max(1e-6,zf-zn);
    const cl=x=>Math.max(0,Math.min(1,x));
    const D=DLV[dlv]||DLV[1],DEPTH_INV=D.inv,DEPTH_LO=D.lo;
    const v=new Float32Array(n);for(let i=0;i<n;i++)if(z[i]){let t=DEPTH_INV*cl((1/z[i]-lo)/sp)+(1-DEPTH_INV)*cl((zf-z[i])/zsp);if(D.g!==1)t=Math.pow(t,D.g);v[i]=DEPTH_LO+(255-DEPTH_LO)*t;}
    if(sepOn){const zz=new Float32Array(n);for(let i=0;i<n;i++)zz[i]=z[i]||1e9;const m1=minF(zz,w,h,ss),m2=minF(zz,w,h,ss*2),TH=.03;
      for(let i=0;i<n;i++){if(!z[i])continue;if(m1[i]<z[i]-TH)v[i]=Math.max(12,v[i]-55);else if(m2[i]<z[i]-TH)v[i]=Math.max(12,v[i]-25);}}
    return v;};
  /* 「深度で見る」：今の画面の大きさで作って、画面に貼る */
  const drawDepthView=()=>{const s=renderer.getDrawingBufferSize(new THREE.Vector2()),w=s.x,h=s.y,z=measure(cam,w,h),v=shade(z,w,h,1);
    if(!dvTex||dvTex.image.width!==w||dvTex.image.height!==h){if(dvTex)dvTex.dispose();dvTex=new THREE.DataTexture(new Uint8Array(w*h*4),w,h);dvTex.colorSpace=THREE.SRGBColorSpace;dvMat.map=dvTex;dvMat.needsUpdate=true;}
    const a=dvTex.image.data;for(let i=0,j=0;i<w*h;i++,j+=4){const c=v&&z[i]?Math.round(v[i]):0;a[j]=a[j+1]=a[j+2]=c;a[j+3]=255;}dvTex.needsUpdate=true;
    renderer.setClearColor(0x000000,1);renderer.render(dvScene,dvCam);};
  /* 深度の範囲を人形にぴったり合わせる（手前が白、奥が黒） */
  const fitDepth=(c,figs)=>{const box=figBox(figs);
    const pts=[];for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])pts.push(new THREE.Vector3(x,y,z));
    c.updateMatrixWorld();const inv=c.matrixWorldInverse;let n=1e9,fa=-1e9;for(const p of pts){const z=-p.applyMatrix4(inv).z;n=Math.min(n,z);fa=Math.max(fa,z);}c.near=Math.max(.01,n-.02);c.far=Math.max(c.near+.1,fa+.02);c.updateProjectionMatrix();};
  /* カメラ c を、人物 figs の全体が入るように、向き k（正面・横・後ろ・上から・下から）から向ける。見る先を返す */
  const frameCam=(c,figs,k)=>{const box=figBox(figs),t=box.getCenter(V()),sz=box.getSize(V());
    const d=Math.max(sz.y,Math.max(sz.x,sz.z)*OH/OW)*2.4,{fw,lf,up}=figs[0].frame;
    /* feet（v214）：仰向けの人物を、脚の方の斜め上から見下ろす（脚が手前・頭が奥） */
    const fwY=fw.clone().applyAxisAngle(up,(figs[0].yaw||0)*D2R);
    const dir={feet:fwY.clone().multiplyScalar(.6).add(up.clone().multiplyScalar(.8)).normalize(),front:fw.clone(),back:fw.clone().negate(),side:lf.clone().negate(),above:fw.clone().multiplyScalar(.55).add(up.clone().multiplyScalar(.85)).normalize(),below:fw.clone().multiplyScalar(.8).add(up.clone().multiplyScalar(-.55)).normalize()}[k]||fw.clone();
    c.position.copy(t).add(dir.multiplyScalar(d));c.up.set(0,1,0);c.lookAt(t);c.updateMatrixWorld();return t;};
  const setView=k=>{if(!S.figs.length)return;const t=frameCam(cam,S.figs,k);ctl.target.copy(t);ctl.update();draw();};

  /* ===== 戻す（直近5回まで） ===== */
  const snapData=()=>({figs:S.figs.map(f=>({model:f.model,ang:JSON.parse(JSON.stringify(f.ang)),pos:f.pos.slice(),yaw:f.yaw||0,tilt:f.tilt||0,scale:f.scale,scl:f.scl.slice(),tags:f.tags||'',body:Object.assign({},f.body)})),cur:S.cur,
    objs:S.objs.map(o=>{const a=attData(o);return{id:o.id,name:o.name,pos:o.pos.slice(),rot:o.rot.slice(),scl:o.scl.slice(),...(a?{att:a}:{})};}),osel:S.osel});
  /* 進む（v151）：戻すと、戻す前の形を S.redo にしまう。新しく変えると S.redo は消える（変えずに終わったときは、元に戻す） */
  const snap=()=>{S.undo.push(snapData());if(S.undo.length>UNDO)S.undo.shift();S.redoBak=S.redo;S.redo=[];drawUndo();};
  const drawUndo=()=>{const n=S.undo.length,r=S.redo.length;$('.p3un').textContent=n?`（${n}）`:'';$('[data-a="undo"]').disabled=!n;
    const rb=$('[data-a="redo"]');rb.hidden=!r;$('.p3rn').textContent=r?`（${r}）`:'';};
  const restore=async d=>{const same=d.figs.length===S.figs.length&&d.figs.every((x,i)=>x.model===S.figs[i].model);
    if(!same){const c={p:cam.position.toArray(),t:ctl.target.toArray()};await loadPose({figs:d.figs.map(x=>({model:x.model,a:x.ang,pos:x.pos,yaw:x.yaw,tilt:x.tilt,scale:x.scale,scl:x.scl,tags:x.tags,body:x.body})),cam:c},true);}
    else d.figs.forEach((x,i)=>{const f=S.figs[i];for(const b in f.ang)f.ang[b]=(x.ang[b]||[0,0,0]).slice();f.pos=x.pos.slice();f.yaw=x.yaw||0;f.tilt=x.tilt||0;f.scale=x.scale;f.scl=(x.scl||[1,1,1]).slice();f.tags=x.tags||'';
      const nb=bodyClean(x.body);if(JSON.stringify(nb)!==JSON.stringify(bodyClean(f.body))){f.body=nb;applyBody(f);}});
    await syncObjs(d.objs,d.osel);
    S.cur=Math.min(d.cur||0,S.figs.length-1);selJoint(S.sel);drawFigs();draw();};

  /* ===== 人物の切りかえ・足す・外す ===== */
  const drawFigs=()=>{const f=F();
    /* 操作する相手を選ぶ並び：人物と、置いた物体（v101。物体は data-osel で、.p3tool のクリックで受ける） */
    const ob=S.osel!=null;
    $('.p3figs').innerHTML=S.figs.map((x,i)=>`<button type="button" data-fig="${i}" class="${i===S.cur&&!ob?'on':''}">人物${i+1}（${MODELS[x.model]}）</button>`).join('')
      +S.objs.map((o,i)=>`<button type="button" data-osel="${i}" class="p3fo${i===S.osel?' on':''}">📦 ${esc(o.name)}</button>`).join('')
      +(ob?'':(S.figs.length<2?'<button type="button" data-fa="add">＋ 2人目を足す</button>':`<button type="button" data-fa="swap">人物1 ⇄ 人物2</button><button type="button" data-fa="del">人物${S.cur+1}を外す</button>`)
      +`<span class="p3sel">${Object.entries(MODELS).map(([k,l])=>`<button type="button" data-model="${k}" class="${f&&f.model===k?'on':''}">${l}</button>`).join('')}</span>`);
    $$('[data-fig]').forEach(b=>b.onclick=()=>{S.cur=+b.dataset.fig;S.osel=null;selJoint(null);drawObjs();});
    $$('[data-model]').forEach(b=>b.onclick=()=>changeModel(b.dataset.model));
    $$('[data-fa]').forEach(b=>b.onclick=()=>({add:act.addFig,del:act.delFig,swap:act.swapFig})[b.dataset.fa]());
    $('.p3sz').textContent=f?Math.round(f.scale*100)+'%':'';drawPos();drawBody();};
  /* 体型の欄に、選んでいる人物の値を出す（なぞっているバー・入力中の欄はそのまま） */
  const drawBody=()=>{const f=F();if(!f)return;const B=f.body||{};$('.p3bh').textContent=`体型（人物${S.cur+1}・${MODELS[f.model]}）`;
    $$('[data-bk]').forEach(r=>{const v=Math.round((B[r.dataset.bk]||1)*100);if(!r._s)r.value=v;r.closest('.p3br').classList.toggle('on',v!==100);});
    $$('[data-bn]').forEach(i=>{if(document.activeElement!==i)i.value=Math.round((B[i.dataset.bn]||1)*100);});
    BODY.forEach(([,L],gi)=>{const n=L.filter(r=>B[r[0]]).length;$(`[data-bgs="${gi}"]`).textContent=n?`（${n}か所 変更）`:'';});
    $('.p3bcp').hidden=S.figs.length<2;};
  /* 数字の欄と、となりのシークバー（i._rg）に値を出す */
  const putV=(i,v)=>{if(document.activeElement!==i)i.value=v;if(i._rg&&!i._rg._s)i._rg.value=v;};
  const drawPos=()=>{const f=F();if(!f)return;$$('[data-pv]').forEach(i=>putV(i,Math.round(f.pos[+i.dataset.pv]*100)));$$('[data-yv]').forEach(i=>putV(i,Math.round(f.yaw||0)));$$('[data-tv]').forEach(i=>putV(i,Math.round(f.tilt||0)));
    $$('[data-fv]').forEach(i=>putV(i,Math.round(f.scl[+i.dataset.fv]*100)));};
  const removeFig=f=>{scene.remove(f.G);for(const m of Object.values(f.marks))markers.remove(m);if(f.mesh0)for(const d of f.mesh0)d.m.geometry.dispose();};
  const addFig=async d=>{const f=await makeFig(d.model||'female');if(d.a)for(const[b,v]of Object.entries(d.a))if(f.ang[b])f.ang[b]=v.slice(0,3);
    const p=d.pos;f.pos=!p?[0,0,0]:p.length===2?[p[0],0,p[1]]:p.slice(0,3);f.yaw=+d.yaw||0;f.tilt=+d.tilt||0;f.scale=d.scale||1;if(Array.isArray(d.scl)&&d.scl.length===3)f.scl=d.scl.map(Number);f.tags=d.tags||'';f.body=bodyClean(d.body);applyBody(f);if(!p||p.length===2)toGround(f);scene.add(f.G);S.figs.push(f);return f;};
  const changeModel=async m=>{const f=F();if(!f||f.model===m)return;msg.hidden=false;msg.textContent='人形を読み込んでいます…';let n;
    try{n=await makeFig(m);}catch(e){msg.hidden=true;toast3('人形を読み込めませんでした');return;}
    snap();n.ang=JSON.parse(JSON.stringify(f.ang));n.pos=f.pos.slice();n.yaw=f.yaw||0;n.tilt=f.tilt||0;/* 向き・傾き（v110・v111）も引きつぐ */n.scale=f.scale;n.scl=f.scl.slice();n.tags=f.tags;n.body=Object.assign({},f.body);applyBody(n);for(const x of S.objs)if(x.att&&x.att.fig===f)x.att.fig=n;/* 体に付けた物体は、新しい人形に付けかえる */removeFig(f);scene.add(n.G);S.figs[S.cur]=n;msg.hidden=true;selJoint(null);drawFigs();draw();};
  /* ポーズを丸ごと読みこむ（keep が true なら、戻すの記録は消さない） */
  const loadPose=async(ps,keep)=>{msg.hidden=false;msg.textContent='人形を読み込んでいます…';
    for(const f of S.figs)removeFig(f);S.figs=[];S.cur=0;if(!keep){S.undo=[];S.redo=[];drawUndo();}
    const figs=ps&&ps.figs&&ps.figs.length?ps.figs:[{model:'female'}];
    try{for(const d of figs.slice(0,2))await addFig(d);}catch(e){msg.textContent='人形を読み込めませんでした。はじめはネットにつないで開いてください。';return;}
    /* 物体：ポーズに objs があれば入れかえる（ない古いポーズを呼び出したときは、今の物体をそのまま残す） */
    if(ps&&Array.isArray(ps.objs))await setObjs(ps.objs);
    msg.hidden=true;selJoint(null);drawFigs();render();for(const f of S.figs)overLim(f);
    if(ps&&ps.cam){cam.position.fromArray(ps.cam.p);ctl.target.fromArray(ps.cam.t);ctl.update();draw();}else setView('front');};
  /* 1人分のポーズ d を、今選んでいる人物だけに当てる（人形・位置の左右と奥行き・大きさはそのまま。地面につけ直す）。ほかの人物はそのまま */
  const applyOne=d=>{const f=F();if(!f)return;for(const b in f.ang)f.ang[b]=d.a&&d.a[b]?d.a[b].slice(0,3):[0,0,0];toGround(f);selJoint(null);drawFigs();draw();overLim(f);};
  /* ふつうの範囲（＋10°）を超える角度があるときは、角度の制限を自動でなくす（v103。I字など。制限があると、動かしたとたんに範囲へ戻ってしまうため） */
  const overLim=f=>{if(S.nolim||!f)return;for(const b in f.ang){if(b==='pelvis')continue;const L=f.info[b]&&f.info[b].lim;if(!L)continue;
      if(f.ang[b].some((v,k)=>v<L[k][0]-MARGIN||v>L[k][1]+MARGIN)){act.nolim();setTimeout(()=>toast3('ふつうの範囲を超える角度があるので、角度の制限をなくしました'),1800);return;}}};
  /* 保存したポーズ ps を、今の人物・物体に足す（v98）。人物は2人まで（入らない人物は飛ばす）。
     保存したときの並び方を保ったまま、全体を今の人物（人物1）の横へずらす。戻り値：飛ばした人物の数 */
  const p3=p=>!p?[0,0,0]:p.length===2?[p[0],0,p[1]]:p.slice(0,3);
  const addPose=async ps=>{const fs=(ps&&ps.figs)||[],os=(ps&&ps.objs)||[],room=Math.max(0,2-S.figs.length),take=fs.slice(0,room),fb=S.figs.length;/* fb：体に付けた物体の人物の番号を、足した人物にずらす */
    const a=S.figs[0],src=fs.length?p3(fs[0].pos):os.length?os[0].pos.slice():[0,0,0];
    let off=[0,0,0];if(a){const gap=a.height*a.scale*.5+(fs.length?0:.3),side=a.frame.lf.clone().multiplyScalar(-gap);off=[a.pos[0]+side.x-src[0],0,a.pos[2]+side.z-src[2]];}
    msg.hidden=false;msg.textContent='人形を読み込んでいます…';let first=-1;
    try{for(const d of take){const q=p3(d.pos),f=await addFig(Object.assign({},d,{pos:[r4(q[0]+off[0]),q[1],r4(q[2]+off[2])]}));if(!d.pos||d.pos.length===2)toGround(f);if(first<0)first=S.figs.indexOf(f);}}
    catch(e){toast3('人形を読み込めませんでした');}
    let miss=0;for(const d of os){try{const o=await makeObj(Object.assign({},d,{_fb:fb,att:d.att&&d.att.f<take.length?d.att:null,pos:[r4(d.pos[0]+off[0]),d.pos[1],r4(d.pos[2]+off[2])]}));scene.add(o.G);S.objs.push(o);}catch(e){miss++;}}
    if(miss)toast3(miss+'個の物体が見つかりませんでした（この端末に取り込まれていない glb です）');
    msg.hidden=true;if(first>=0)S.cur=first;S.osel=null;selJoint(null);drawFigs();drawObjs();render();for(const f of S.figs)overLim(f);return fs.length-take.length;};
  /* 深度ポーズとして保存するときに渡す情報。tags は人物1、tags2 は人物2 のタグ、n は人数 */
  /* 頭・肩・胸の位置（v145）：保存する深度の画像の中での位置（左上 0,0 → 右下 1,1）。シーンで部位を表示し、顔の見切れを人物ごとに合わせるのに使う。
     head：頭の真ん中（Head の骨から首の向きにのばした所）、top：頭のてっぺん、neck：首の付け根、shL・shR：両肩、chest：胸 */
  const figKp=()=>{if(!S.figs.length)return[];poseAll();const c2=cam.clone();c2.aspect=OW/OH;c2.updateProjectionMatrix();c2.updateMatrixWorld();
    const P2=v=>{if(!v)return null;const q=v.clone().project(c2);return[+((q.x+1)/2).toFixed(4),+((1-q.y)/2).toFixed(4)];};
    return S.figs.map(f=>{const w=n=>f.bones[n]?f.bones[n].getWorldPosition(V()):null,hd=w('Head'),nk=w('neck_01');
      const up=hd&&nk?hd.clone().sub(nk):null,hc=up?hd.clone().add(up.clone().multiplyScalar(1.1)):hd,tp=up?hd.clone().add(up.clone().multiplyScalar(2.3)):null;
      return{head:P2(hc),top:P2(tp),neck:P2(nk),shL:P2(w('upperarm_l')),shR:P2(w('upperarm_r')),chest:P2(w('spine_03')||w('spine_02'))};});};
  const metaOut=()=>({name:(S.meta&&S.meta.name)||'',cat:(S.meta&&S.meta.cat)||'',tags:(S.figs[0]&&S.figs[0].tags)||'',tags2:(S.figs[1]&&S.figs[1].tags)||'',n:S.figs.length,view:figView(),kp:figKp()});
  /* 人物ごとの、深度の画像の中での左右の位置と体の向き（v127）。シーンで、立ち位置・向きのタグを作るのに使う。
     x：体のまん中（骨盤と首の間）の横の位置（画像の左端 0〜右端 1）。
     f：体の前（左肩→右肩と、骨盤→首から求める）がカメラに対してどちらを向くか。'v' こちら向き・'a' 背中・'r' 画像の右向き・'l' 左向き・'' わからない（寝そべって上や下を向くなど） */
  const figView=()=>{if(!S.figs.length)return[];poseAll();const c2=cam.clone();c2.aspect=OW/OH;c2.updateProjectionMatrix();c2.updateMatrixWorld();
    const R=V().setFromMatrixColumn(c2.matrixWorld,0),B=V().setFromMatrixColumn(c2.matrixWorld,2);
    return S.figs.map(f=>{const w=n=>f.bones[n]?f.bones[n].getWorldPosition(V()):null,pv=w('pelvis'),nk=w('neck_01')||w('Head'),ul=w('upperarm_l'),ur=w('upperarm_r');
      if(!pv||!nk)return{x:.5,f:''};const ctr=pv.clone().add(nk).multiplyScalar(.5),x=+((ctr.clone().project(c2).x+1)/2).toFixed(3);
      if(!ul||!ur)return{x,f:''};const up=nk.clone().sub(pv),lf=ul.clone().sub(ur),fw=V().crossVectors(lf,up).normalize();
      const fr=fw.dot(B),sd=fw.dot(R);if(Math.hypot(fr,sd)<.5)return{x,f:''};const a=Math.atan2(sd,fr)/D2R;
      return{x,f:Math.abs(a)<50?'v':Math.abs(a)>130?'a':a>0?'r':'l'};});};
  const poseData=()=>({figs:S.figs.map(f=>{const a={};for(const[b,v]of Object.entries(f.ang))if(v.some(x=>x))a[b]=v.map(x=>Math.round(x*10)/10);return{model:f.model,a,pos:f.pos.map(x=>+x.toFixed(4)),...(f.yaw?{yaw:+(+f.yaw).toFixed(1)}:{}),...(f.tilt?{tilt:+(+f.tilt).toFixed(1)}:{}),scale:+f.scale.toFixed(3),...(f.scl.some(v=>v!==1)?{scl:f.scl.map(v=>+v.toFixed(3))}:{}),...(f.tags?{tags:f.tags}:{}),...(Object.keys(bodyClean(f.body)).length?{body:bodyClean(f.body)}:{})};}),
    cam:{p:cam.position.toArray().map(v=>+v.toFixed(4)),t:ctl.target.toArray().map(v=>+v.toFixed(4))},...(S.objs.length?{objs:S.objs.map(objData)}:{})});

  /* ===== 物体の画面 ===== */
  const drawObjs=()=>{const so=O();
    /* 物体の選び方は、いちばん上の人物の並び（drawFigs）。ここは呼び出し方の説明だけ */
    $('.p3ol').innerHTML=S.objs.length?'<p class="p3hint" style="margin:6px 0 0">置いた物体は、いちばん上の人物の並び（📦）から選べます。</p>'
      :'<p class="p3hint" style="margin:6px 0 0">まだ置いていません。「📦 物体を呼び出す」から glb ファイルを取り込むと、椅子・ベッドなどの物を置けます。</p>';
    /* 選んでいるとき：設定を道具の欄のいちばん上に出す（3Dの画面は、いつも上に止まっている） */
    if(so&&S.sel)selJoint(null);
    const was=!$('.p3oe').hidden;$('.p3oe').hidden=!so;el.classList.toggle('p3om',!!so);
    if(so){$('.p3on').textContent='物体：'+so.name;if(!was||S._olast!==S.osel)el.scrollTop=0;}S._olast=S.osel;
    drawFigs();drawOAx();drawObjVals();drawAtt();draw();};
  /* 体に付ける欄：人物ごとの部位を選ぶ。付いているときは、その部位を選んでおく */
  const drawAtt=()=>{const o=O();if(!o)return;const a=o.att&&S.figs.includes(o.att.fig)?o.att:null,sel=$('.p3asel'),fi=a?S.figs.indexOf(a.fig):S.cur;
    const cur=a?fi+'|'+a.b:(sel.value&&S.figs[+sel.value.split('|')[0]]?sel.value:fi+'|hand_r');
    sel.innerHTML=S.figs.map((f,i)=>`<optgroup label="人物${i+1}（${MODELS[f.model]}）">${ATT.map(([b,l])=>`<option value="${i}|${b}">人物${i+1}・${l}</option>`).join('')}</optgroup>`).join('');sel.value=cur;
    $('.p3adt').hidden=!a;$('.p3ast').innerHTML=a?`<b>人物${fi+1}の${ATTN[a.b]}に付いています。</b>ポーズを変えても一緒に動きます。位置・角度を動かすと、付け方も一緒に変わります。`
      :'まだ体に付いていません。部位を選んで「部位の所へ移して付ける」を押すと、その部位の所へ移って付きます（そのあと矢印・輪で位置と向きを合わせます）。';};
  const drawOAx=()=>{$$('[data-oa="ax"]').forEach(b=>b.classList.toggle('on',+b.dataset.k===S.oax));};
  const drawObjVals=()=>{const o=O();if(!o)return;$$('[data-ov]').forEach(i=>{const k=i.dataset.ov,v=o[{p:'pos',r:'rot',s:'scl'}[k]][+i.dataset.oi];putV(i,OK[k].show(v));});};
  const KEY={p:'pos',r:'rot',s:'scl'};
  const setOV=(o,k,i,v)=>{if(k==='r')v=wrapDeg(v);if(k==='s')v=Math.max(.01,Math.min(100,v));o[KEY[k]][i]=k==='p'?r4(v):+(+v).toFixed(4);};
  const objAdd=async(d,quiet)=>{msg.hidden=false;msg.textContent='物体を読み込んでいます…';let o;
    try{o=await makeObj(d);}catch(e){msg.hidden=true;toast3('物体を読み込めませんでした');return null;}
    snap();if(!d.pos){const f=F(),gap=f?f.height*f.scale*.25+Math.max(o.size.x,o.size.z)/2+.1:0,off=f?f.frame.lf.clone().multiplyScalar(-gap):V();
      o.pos=[r4((f?f.pos[0]:0)+off.x),0,r4((f?f.pos[2]:0)+off.z)];objGround(o);}
    scene.add(o.G);S.objs.push(o);S.osel=S.objs.length-1;msg.hidden=true;drawObjs();
    if(!quiet)toast3('「'+o.name+'」を置きました'+(o.fit?'（大きさを 1m に合わせました）':''));return o;};
  /* 物体のボタン（.p3obj の一覧と、いちばん上の .p3oe の設定）。data-osel・data-ok・data-oa だけを受ける */
  $('.p3tool').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
    if(ds.osel!=null){const i=+ds.osel;S.osel=S.osel===i?null:i;drawObjs();return;}
    const o=O();if(!o)return;
    if(ds.oa==='desel'){S.osel=null;drawObjs();$('.p3obj').scrollIntoView({block:'nearest'});return;}
    if(ds.oa==='ax'){S.oax=+ds.k;drawOAx();return;}
    if(ds.oa==='rs'){snap();objRot(S.oax,(+ds.d)*5);return;}
    if(ds.ok){snap();const k=ds.ok,i=+ds.oi;setOV(o,k,i,o[KEY[k]][i]+(+ds.d)*OK[k].st);draw();return;}
    if(!ds.oa)return;
    if(ds.oa==='sAll'){snap();const m=+ds.d>0?1.1:1/1.1;for(let i=0;i<3;i++)setOV(o,'s',i,o.scl[i]*m);draw();}
    else if(ds.oa==='att'||ds.oa==='attSnap'){const[fi,b]=$('.p3asel').value.split('|'),fig=S.figs[+fi];if(!fig||!fig.bones[b])return;snap();poseAll();
      if(ds.oa==='attSnap'){const T=boneTR(fig,b);o.pos=[r4(T.p.x),r4(T.p.y),r4(T.p.z)];}
      o.att={fig,b,lp:null,lq:null};o._wp=null;draw();drawAtt();toast3(`「${o.name}」を人物${+fi+1}の${ATTN[b]}に付けました。ポーズを変えても一緒に動きます`);}
    else if(ds.oa==='detach'){if(!o.att)return;snap();o.att=null;drawAtt();draw();toast3('体から外しました（今の場所に置いたままです）');}
    else if(ds.oa==='ground'){snap();objGround(o);draw();toast3('物体のいちばん低い所を地面につけました');}
    else if(ds.oa==='rot0'){snap();o.rot=[0,0,0];draw();}
    else if(ds.oa==='scl0'){snap();o.scl=[1,1,1];draw();}
    else if(ds.oa==='dup'){const d=objData(o);d.pos=[r4(d.pos[0]+.2),d.pos[1],d.pos[2]];objAdd(d,true);}
    else if(ds.oa==='del'){snap();removeObj(o);S.objs.splice(S.osel,1);S.osel=null;drawObjs();}});
  $('.p3tool').addEventListener('change',e=>{const inp=e.target.closest('[data-ov]');const o=O();if(!inp||!o)return;const v=parseFloat(inp.value);if(!isFinite(v))return drawObjVals();
    snap();const k=inp.dataset.ov;setOV(o,k,+inp.dataset.oi,OK[k].read(v));draw();});
  /* 取り込んだ glb の一覧 */
  const drawOLib=async()=>{const box=$('.p3olist');let L=[];try{L=await ODB.list();}catch(e){box.innerHTML='<p class="p3hint" style="padding:0 10px">この端末の入れ物を開けませんでした。</p>';return;}
    box.innerHTML=L.length?L.map(it=>`<div class="p3it p3oit"><div><b>${esc(it.name)}</b><small>${kb(it.size||0)}</small>
      <div class="p3row"><button type="button" class="btn sm" data-oput="${it.id}">呼び出す</button><button type="button" class="btn ghost sm" data-oren="${it.id}">名前を変える</button><button type="button" class="btn ghost sm" data-odel="${it.id}">消す</button></div></div></div>`).join('')
      :'<p class="p3hint" style="padding:0 10px">まだありません。上の「＋ glb ファイルを取り込む」から取り込めます。</p>';
    const find=id=>L.find(x=>x.id===id);
    box.querySelectorAll('[data-oput]').forEach(b=>b.onclick=async()=>{const it=find(b.dataset.oput);if(!it)return;$('.p3olib').hidden=true;await objAdd({id:it.id,name:it.name});});
    box.querySelectorAll('[data-oren]').forEach(b=>b.onclick=async()=>{const it=find(b.dataset.oren);if(!it)return;const nm=prompt('物体の名前',it.name);if(!nm||!nm.trim())return;
      it.name=nm.trim();await ODB.rename(it);for(const o of S.objs)if(o.id===it.id)o.name=it.name;drawObjs();drawOLib();});
    box.querySelectorAll('[data-odel]').forEach(b=>b.onclick=async()=>{const it=find(b.dataset.odel);if(!it||!confirm('「'+it.name+'」をこの端末から消しますか？\n（今置いている物体はそのまま残りますが、保存したポーズで呼び出せなくなります）'))return;
      await ODB.del(it.id);if(window.markDeleted)window.markDeleted(it.id);/* 自動同期でほかの端末からも消す */drawOLib();});};
  $('.p3oin').onchange=async e=>{const fs=[...e.target.files];e.target.value='';let n=0,last=null;
    for(const f of fs){try{const buf=await f.arrayBuffer();const head=new TextDecoder().decode(new Uint8Array(buf,0,Math.min(4,buf.byteLength)));if(head!=='glTF'){toast3('「'+f.name+'」は glb ではありません');continue;}
        await parseGlb(buf.slice(0));const m={id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:f.name.replace(/\.glb$/i,''),size:buf.byteLength,created:Date.now()};
        await ODB.add(m,buf);n++;last=m;}catch(err){toast3('「'+f.name+'」を読み込めませんでした');}}
    await drawOLib();
    /* 1つだけ取り込んだときは、そのまま置く */
    if(n===1&&fs.length===1){$('.p3olib').hidden=true;await objAdd({id:last.id,name:last.name});}else if(n)toast3(n+'個の glb を取り込みました');};

  /* ===== 関節 ===== */
  const showAng=()=>{const f=F(),b=S.sel;if(!f||!b||!f.info[b]){$('.p3ang').textContent='';return;}const k=S.ax,L=f.info[b].lim[k];
    const hl=b==='Head'&&S.hlink&&f.info.neck_01;
    $('.p3ang').innerHTML=`<span style="color:${hex(AXC[k])}">${AXN[k]}</span> ${Math.round(f.ang[b][k])}°`+(hl?`（首 ${Math.round(f.ang.neck_01[k])}°と合わせて ${Math.round(f.ang[b][k]+f.ang.neck_01[k])}°）`:b==='pelvis'?'':`（ふつうは ${L[0]}〜${L[1]}°${S.nolim?'・制限なし':''}）`);};
  const selJoint=b=>{S.sel=b&&F()&&F().info[b]?b:null;$('.p3hl').hidden=S.sel!=='Head';{const hd=/^hand_[lr]$/.test(S.sel||''),ft=/^foot_[lr]$/.test(S.sel||'');$('.p3fh').hidden=!(S.sel==='Head'||hd||ft);$('.p3fhw').textContent=hd?'指':ft?'足先':'顔';$('.p3fhx').hidden=hd||ft;}if(S.sel)S.mv=null;if(S.sel&&S.osel!=null){S.osel=null;drawObjs();}/* 関節を選んだら、物体の選択はやめる */const j=JOINTS.find(x=>x[0]===S.sel);$('.p3jn b').textContent=j?j[1]:'（体の点をタップ）';showAng();draw();};
  let limT=0;
  /* 1つの関節を deg だけ回す。回せた分と、止まる所に当たったかを返す */
  const turn=(f,b,k,deg)=>{const L=f.info[b].lim[k],a=f.ang[b];let v=a[k]+deg,hit=false;
    /* 制限なし（v103）のときと腰は、-180〜180° でひと回りする */
    if(b==='pelvis'||S.nolim)v=((v+180)%360+360)%360-180;
    else{const lo=L[0]-MARGIN,hi=L[1]+MARGIN;if(v<lo||v>hi){v=Math.max(lo,Math.min(hi,v));hit=true;}}
    const done=b==='pelvis'||S.nolim?deg:v-a[k];a[k]=v;return{done,hit};};
  /* 頭（と首）の「前後」k=0 と「ひねり」k=2 の合計を nod・tw にして、顔の前の向き（世界の向き）を返す */
  const setHeadTot=(f,k,tot)=>{f.ang.Head[k]=0;if(S.hlink&&f.info.neck_01){f.ang.neck_01[k]=0;const r1=turn(f,'neck_01',k,tot/2),r2=turn(f,'Head',k,tot-r1.done);const left=tot-r1.done-r2.done;if(Math.abs(left)>1e-6)turn(f,'neck_01',k,left);}else turn(f,'Head',k,tot);};
  const headTot=(f,k)=>f.ang.Head[k]+(S.hlink&&f.info.neck_01?f.ang.neck_01[k]:0);
  const faceDir=(f,nod,tw)=>{setHeadTot(f,0,nod);setHeadTot(f,2,tw);for(const b of['neck_01','Head'])if(f.info[b])applyBone(f,b);
    const h=f.bones.Head;h.updateWorldMatrix(true,false);return f.faceL.clone().applyQuaternion(h.getWorldQuaternion(Q())).normalize();};
  /* 顔が d（世界の向き、長さ1）を向くように、前後・ひねりを数で合わせる（2つの角度のガウス・ニュートン法。1回に30°まで） */
  const aimHead=(f,d)=>{let nod=headTot(f,0),tw=headTot(f,2);const h=2;
    for(let it=0;it<8;it++){const c=faceDir(f,nod,tw),e=d.clone().sub(c);if(e.length()<.002)break;
      const a=faceDir(f,nod+h,tw).sub(c).divideScalar(h),b=faceDir(f,nod,tw+h).sub(c).divideScalar(h);
      const aa=a.dot(a)+1e-6,bb=b.dot(b)+1e-6,ab=a.dot(b),ae=a.dot(e),be=b.dot(e),det=aa*bb-ab*ab;if(Math.abs(det)<1e-9)break;
      let dn=(bb*ae-ab*be)/det,dt=(aa*be-ab*ae)/det;const m=Math.max(Math.abs(dn),Math.abs(dt));if(m>30){dn*=30/m;dt*=30/m;}
      nod=headTot(f,0)+dn;tw=headTot(f,2)+dt;faceDir(f,nod,tw);nod=headTot(f,0);tw=headTot(f,2);}
    faceDir(f,nod,tw);showAng();draw();};
  /* 指が d（世界の向き、長さ1）を向くように、手首の前後・左右と、ひじのひねりを合わせる（動きの少ない答え。1回に30°まで） */
  /* 足首（v121）も同じ：足首の前後・左右と、もも（thigh）のひねり */
  const aimHand=(f,b,d)=>{const sd=b.slice(-1),isF=/^foot_/.test(b),la=(isF?'thigh_':'lowerarm_')+sd,L=f[(isF?'footL_':'handL_')+sd];if(!L||!f.info[la])return;
    const P=[[b,0],[b,1],[la,2]],setA=(bn,k,v)=>{f.ang[bn][k]=0;turn(f,bn,k,v);};
    const dirOf=x=>{P.forEach(([bn,k],i)=>setA(bn,k,x[i]));applyBone(f,la);applyBone(f,b);const h=f.bones[b];h.updateWorldMatrix(true,false);return L.clone().applyQuaternion(h.getWorldQuaternion(Q())).normalize();};
    let x=P.map(([bn,k])=>f.ang[bn][k]);const h=2;
    for(let it=0;it<10;it++){const c=dirOf(x),e=d.clone().sub(c);if(e.length()<.002)break;
      const J=P.map((_,i)=>{const y=x.slice();y[i]+=h;return dirOf(y).sub(c).divideScalar(h);});
      /* (J Jᵀ + λI) y = e、Δ = Jᵀ y（3×3） */
      const A=new THREE.Matrix3(),lam=.02*J.reduce((a,v)=>a+v.lengthSq(),0)+1e-6,col=k=>J.map(v=>v.getComponent(k));
      const m=[];for(let r=0;r<3;r++)for(let q=0;q<3;q++){const a=col(r),bb=col(q);m.push(a.reduce((s,v,i)=>s+v*bb[i],0)+(r===q?lam:0));}
      A.set(...m);if(Math.abs(A.determinant())<1e-30)break;/* 1°あたりの変化は小さいので、行列式もとても小さくなる（λ で必ず解ける） */A.invert();const y=e.clone().applyMatrix3(A);
      let dx=J.map(v=>v.dot(y));const mx=Math.max(...dx.map(Math.abs));if(mx>30)dx=dx.map(v=>v*30/mx);
      x=x.map((v,i)=>v+dx[i]);dirOf(x);x=P.map(([bn,k])=>f.ang[bn][k]);}
    dirOf(x);showAng();draw();};
  el.__p3aim=(b,d)=>{const f=F();if(f)aimHand(f,b,new THREE.Vector3(...d).normalize());const h=f.bones[b];h.updateWorldMatrix(true,false);return f[(/^foot_/.test(b)?'footL_':'handL_')+b.slice(-1)].clone().applyQuaternion(h.getWorldQuaternion(Q())).toArray().map(v=>+v.toFixed(3));};/* 確かめるとき用 */
  /* 骨 b の向き（親の中）が qT になるような 前後・左右・ひねり を、今の数から少しずつ合わせて求める（v123。減衰つき最小二乗、3つの角度） */
  const fitAng=(f,b,qT)=>{const bone=f.bones[b],qOf=x=>{f.ang[b]=x;applyBone(f,b);return bone.quaternion.clone();};
    const res=x=>{const d=qOf(x).invert().premultiply(qT.clone());if(d.w<0){d.x=-d.x;d.y=-d.y;d.z=-d.z;d.w=-d.w;}/* qT と今の差（回す向き×角度） */
      const sn=Math.hypot(d.x,d.y,d.z),an=2*Math.atan2(sn,d.w);return sn<1e-9?new THREE.Vector3():new THREE.Vector3(d.x,d.y,d.z).multiplyScalar(an/sn);};
    let x=f.ang[b].slice();const h=.5;
    for(let it=0;it<8;it++){const e=res(x);if(e.length()<1e-5)break;
      const J=[0,1,2].map(i=>{const y=x.slice();y[i]+=h;return res(y).sub(e).divideScalar(-h);});
      const A=new THREE.Matrix3(),lam=1e-4*J.reduce((a,v)=>a+v.lengthSq(),0)+1e-12,col=k=>J.map(v=>v.getComponent(k));
      const m=[];for(let r=0;r<3;r++)for(let q=0;q<3;q++){const a=col(r),bb=col(q);m.push(a.reduce((t,v,i)=>t+v*bb[i],0)+(r===q?lam:0));}
      A.set(...m);if(Math.abs(A.determinant())<1e-30)break;A.invert();const y=e.clone().applyMatrix3(A);
      let dx=J.map(v=>v.dot(y));const mx=Math.max(...dx.map(Math.abs));if(mx>30)dx=dx.map(v=>v*30/mx);x=x.map((v,i)=>v+dx[i]);}
    f.ang[b]=x.map(v=>+(((v+180)%360+360)%360-180).toFixed(3));applyBone(f,b);};
  /* 制限なしのとき、輪 k（角度 0° のときの向きの軸）のまわりに deg 度回す（v123） */
  const rotFree=(k,deg)=>{const f=F(),b=S.sel;if(!f||!b||!f.info[b])return;S.ax=k;
    const one=(bn,dg)=>{const ax=b==='Head'&&bn!==b?axisRest(f,b,k).applyQuaternion(f.bones[bn].parent.getWorldQuaternion(Q()).invert()):axisP(f,bn,k);
      applyBone(f,bn);fitAng(f,bn,Q().setFromAxisAngle(ax.normalize(),dg*D2R).multiply(f.bones[bn].quaternion.clone()));};
    if(b==='Head'&&S.hlink&&f.info.neck_01){f.bones.Head.updateWorldMatrix(true,false);one('neck_01',deg/2);f.bones.Head.updateWorldMatrix(true,false);one('Head',deg/2);}
    else one(b,deg);
    showAng();draw();};
  el.__p3free=(b,k,deg)=>{S.sel=b;rotFree(k,deg);const f=F();return{ang:f.ang[b].map(v=>+v.toFixed(2)),ax:[0,1,2].map(i=>gAxis(i).toArray().map(v=>+v.toFixed(3)))};};/* 確かめるとき用 */
  const rotate=(k,deg)=>{const f=F(),b=S.sel;if(!f||!b||!f.info[b])return;S.ax=k;let hit;
    /* 頭と首の連動（v112）：頭を回すと、首と半分ずつ回す。片方が止まったら、もう片方が残りを回す */
    if(b==='Head'&&S.hlink&&f.info.neck_01){const r1=turn(f,'neck_01',k,deg/2),r2=turn(f,'Head',k,deg-r1.done);let left=deg-r1.done-r2.done;
      if(Math.abs(left)>1e-6){const r3=turn(f,'neck_01',k,left);left-=r3.done;}hit=Math.abs(left)>1e-6;}
    else hit=turn(f,b,k,deg).hit;
    if(hit&&Date.now()-limT>1500){limT=Date.now();toast3('これ以上は曲がりません（ふつうの範囲＋10°で止めています）');}
    showAng();draw();};

  /* ===== 指の操作：輪をなぞる→回す。点をタップ→関節を選ぶ。ほかはカメラ（OrbitControls より先に受ける） ===== */
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  const scrAng=(e,c)=>Math.atan2(-(e.clientY-c.y),e.clientX-c.x);
  const ctr=()=>{const r=cv.getBoundingClientRect(),p=gizmo.position.clone().project(cam);return{x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height};};
  let rd=null,pd=null,pan=null,spin=null,spinTold=false,nPtr=0,mvd=null,lastTap=null,fd=null;/* fd：顔の向きの矢印をつかんでいる {id,tip} *//* spin：長押しで人物・物体ぜんたいを回している {id,t,i} */
  const scr=p=>{const r=cv.getBoundingClientRect(),q=p.clone().project(cam);return{x:r.left+(q.x+1)/2*r.width,y:r.top+(1-q.y)/2*r.height};};
  const rayAt=e=>{const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);};
  /* 指の下の人物・物体（いちばん手前）。なければ null */
  const pickAt=e=>{rayAt(e);const L=[...S.figs.map((f,i)=>({G:f.G,t:'fig',i})),...S.objs.map((o,i)=>({G:o.G,t:'obj',i}))];
    const h=ray.intersectObjects(L.map(x=>x.G),true)[0];if(!h)return null;return L.find(x=>{let n=h.object;while(n){if(n===x.G)return true;n=n.parent;}return false;})||null;};
  /* 長押しで、カメラを平行に動かす（OrbitControls を止めて、画面のなぞった分だけ動かす） */
  const panBy=(dx,dy)=>{const h=cv.getBoundingClientRect().height||1,dist=cam.position.distanceTo(ctl.target),k=2*dist*Math.tan(cam.fov*D2R/2)/h;
    const rgt=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0),upv=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
    const off=rgt.multiplyScalar(-dx*k).add(upv.multiplyScalar(dy*k));cam.position.add(off);ctl.target.add(off);ctl.update();draw();};
  const endPan=()=>{if(pd&&pd.lp)clearTimeout(pd.lp);if(pan){pan=null;ctl.enabled=true;cv.classList.remove('p3pan');}if(spin){spin=null;S.spinG=null;ctl.enabled=true;cv.classList.remove('p3spin');draw();}};
  cv.addEventListener('pointerdown',()=>{nPtr++;if(nPtr>1)endPan();},true);
  cv.addEventListener('pointerup',()=>{nPtr=Math.max(0,nPtr-1);},true);cv.addEventListener('pointercancel',()=>{nPtr=Math.max(0,nPtr-1);endPan();},true);
  cv.addEventListener('pointerdown',e=>{if(pd&&pd.lp)clearTimeout(pd.lp);pd={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,id:e.pointerId};
    const pk=S.depthView?null:pickAt(e);/* 指の下の人物・物体（長押しで回す相手） */
    pd.lp=setTimeout(()=>{if(!pd||pd.moved||rd||mvd||nPtr>1)return;
      if(pk){spin={id:pd.id,t:pk.t,i:pk.i};S.spinG={t:pk.t,i:pk.i,dir:''};snap();ctl.enabled=false;cv.classList.add('p3spin');
        if(pk.t==='fig'&&S.cur!==pk.i){S.cur=pk.i;selJoint(null);drawFigs();}else if(pk.t==='obj'&&S.osel!==pk.i){S.osel=pk.i;drawObjs();}
        if(!spinTold){spinTold=true;toast3('左右になぞると回り、上下になぞると前後に傾きます');}}
      else{pan={id:pd.id};ctl.enabled=false;cv.classList.add('p3pan');}
      if(navigator.vibrate)try{navigator.vibrate(15);}catch(_){}},450);
    /* ダブルタップの2回目（0.35秒以内・30px 以内）は、輪や矢印をつかまない（1回目で関節を選ぶと、指の下に輪が出るため） */
    if(lastTap&&Date.now()-lastTap.t<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30)return;
    /* 移動の矢印をつかんだ：矢印の画面の上の向きに、なぞった分だけ動かす（矢印が画面の奥を向いているときは、上下になぞる） */
    if(mgiz.visible){rayAt(e);const ah=ray.intersectObjects(ahits,false)[0],t=ah&&mvTarget();
      if(t){e.preventDefault();e.stopImmediatePropagation();try{cv.setPointerCapture(e.pointerId);}catch(_){}clearTimeout(pd.lp);snap();
        const k=ah.object.userData.k,L=mgiz.scale.x,s0=scr(mgiz.position),s1=scr(mgiz.position.clone().addScaledVector(AXV[k],L));let dx=s1.x-s0.x,dy=s1.y-s0.y,len=Math.hypot(dx,dy);
        let dir,mpp;if(len>=15){dir={x:dx/len,y:dy/len};mpp=L/len;}
        else{const h=cv.getBoundingClientRect().height||1,away=AXV[k].dot(new THREE.Vector3().subVectors(mgiz.position,cam.position))>0;dir={x:0,y:away?-1:1};mpp=2*cam.position.distanceTo(mgiz.position)*Math.tan(cam.fov*D2R/2)/h;}
        mvd={k,id:e.pointerId,x0:e.clientX,y0:e.clientY,dir,mpp,start:t.pos[k]};return;}}
    /* 顔の向きの矢印の先をつかんだ（輪より先に受ける） */
    if(farr.visible){rayAt(e);if(ray.intersectObject(farrHit,false)[0]){e.preventDefault();e.stopImmediatePropagation();try{cv.setPointerCapture(e.pointerId);}catch(_){}clearTimeout(pd.lp);snap();
      fd={id:e.pointerId,tip:farrHit.getWorldPosition(V())};return;}}
    if(!gizmo.visible)return;rayAt(e);
    const hit=ray.intersectObjects(hits,false)[0];if(!hit)return;
    e.preventDefault();e.stopImmediatePropagation();try{cv.setPointerCapture(e.pointerId);}catch(_){}
    clearTimeout(pd.lp);const c=ctr();snap();const jo=!!(F()&&S.sel&&F().info[S.sel]);rd={k:hit.object.userData.k,c,a:scrAng(e,c),id:e.pointerId,obj:!jo};
    if(jo){S.ax=rd.k;showAng();}else{S.oax=rd.k;drawOAx();}});
  const ctl=new OrbitControls(cam,cv);ctl.enableDamping=false;ctl.rotateSpeed=.8;ctl.addEventListener('change',draw);
  cv.addEventListener('pointermove',e=>{
    if(pan&&pan.id===e.pointerId&&pd){panBy(e.clientX-pd.lx,e.clientY-pd.ly);pd.lx=e.clientX;pd.ly=e.clientY;pd.moved=true;return;}
    /* 長押しで回す：左右になぞった分だけ、床の上で回す（1px で 0.6°。手前の面が指と同じ向きに動く） */
    if(spin&&spin.id===e.pointerId&&pd){const d=(e.clientX-pd.lx)*.6,dv=(e.clientY-pd.ly)*.6;if(S.spinG&&(d||dv))S.spinG.dir=Math.abs(d)>=Math.abs(dv)?'h':'v';pd.lx=e.clientX;pd.ly=e.clientY;pd.moved=true;
      if(spin.t==='fig'){const f=S.figs[spin.i];if(f){f.yaw=wrapDeg((f.yaw||0)+d);
          /* 上下：人物の前がカメラを向いていれば前へ、背中が向いていれば後ろへ倒す（指を下へ動かすと頭がこちらへ来る） */
          const fw=f.frame.fw.clone().applyQuaternion(Q().setFromAxisAngle(f.frame.up,(f.yaw||0)*D2R)),tc=cam.position.clone().sub(f.G.position);tc.y=0;
          f.tilt=wrapDeg((f.tilt||0)+dv*(fw.dot(tc)>=0?1:-1));drawPos();}}
      else{const o=S.objs[spin.i];if(o){const q=Q().setFromEuler(new THREE.Euler(o.rot[0]*D2R,o.rot[1]*D2R,o.rot[2]*D2R)),rgt=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0);
          q.premultiply(Q().setFromAxisAngle(new THREE.Vector3(0,1,0),d*D2R)).premultiply(Q().setFromAxisAngle(rgt,dv*D2R));const eu=new THREE.Euler().setFromQuaternion(q);
          o.rot=[eu.x,eu.y,eu.z].map(v=>+wrapDeg(v/D2R).toFixed(2));drawObjVals();}}
      draw();return;}
    if(pd&&pd.id===e.pointerId){pd.lx=e.clientX;pd.ly=e.clientY;if(Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>8){pd.moved=true;clearTimeout(pd.lp);}}
    /* 顔の向きの矢印：指の下の、頭のまわりの球の上の点（今の先にいちばん近い方）へ向ける。球に当たらなければ、いちばん近い所 */
    if(fd&&fd.id===e.pointerId){const f=F(),ai=aimInfo(f);if(!ai)return;rayAt(e);const O=ai.O,L=ai.len,dir=ray.ray.direction,oc=ray.ray.origin.clone().sub(O);
      const b=oc.dot(dir),c=oc.dot(oc)-L*L,disc=b*b-c;let P;
      if(disc>=0){const sq=Math.sqrt(disc),P1=ray.ray.at(-b-sq,V()),P2=ray.ray.at(-b+sq,V());P=P1.distanceTo(fd.tip)<=P2.distanceTo(fd.tip)?P1:P2;}
      else{const cl=ray.ray.at(-b,V());P=O.clone().add(cl.sub(O).setLength(L));}
      fd.tip=P;const dd=P.clone().sub(O).normalize();if(ai.b==='Head')aimHead(f,dd);else aimHand(f,ai.b,dd);return;}
    if(mvd&&mvd.id===e.pointerId){const t=mvTarget();if(!t)return;const d=((e.clientX-mvd.x0)*mvd.dir.x+(e.clientY-mvd.y0)*mvd.dir.y)*mvd.mpp;t.pos[mvd.k]=r4(mvd.start+d);draw();return;}
    if(!rd||rd.id!==e.pointerId)return;const a=scrAng(e,rd.c);let d=a-rd.a;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;rd.a=a;
    const n=gAxis(rd.k),tow=cam.position.clone().sub(gizmo.position).dot(n)>0?1:-1;if(rd.obj)objRot(rd.k,d/D2R*tow);else if(S.nolim)rotFree(rd.k,d/D2R*tow);else rotate(rd.k,d/D2R*tow);});
  cv.addEventListener('pointerup',e=>{if(pd&&pd.lp)clearTimeout(pd.lp);if((pan&&pan.id===e.pointerId)||(spin&&spin.id===e.pointerId)){endPan();pd=null;return;}/* 輪・矢印をつかんでも、ほとんど動かさずに離したときは「タップ」として扱う（v101。輪の上からでもダブルタップできるように）。
       そのときは、つかんだときの戻すの記録も取り消す */
    const grab=(rd&&rd.id===e.pointerId)||(mvd&&mvd.id===e.pointerId)||(fd&&fd.id===e.pointerId);
    if(grab){const tapped=pd&&pd.id===e.pointerId&&!pd.moved;rd=null;mvd=null;fd=null;pd=null;if(!tapped)return;S.undo.pop();S.redo=S.redoBak||[];drawUndo();
      /* 1回目は覚えるだけ（選んでいる関節・物体はそのまま）。2回目ならダブルタップ */
      const now=Date.now();if(lastTap&&now-lastTap.t<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30){lastTap=null;const tg=pickAt(e)||(O()?{t:'obj',i:S.osel}:{t:'fig',i:S.cur});enterMove({t:tg.t,i:tg.i});}
      else lastTap={t:now,x:e.clientX,y:e.clientY};return;}
    if(!pd||pd.id!==e.pointerId)return;const t=!pd.moved;pd=null;if(!t)return;
    /* ダブルタップ（0.35秒以内・30px 以内）：人物・物体に移動の矢印を出す */
    const now=Date.now(),dbl=!!(lastTap&&now-lastTap.t<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30);lastTap=dbl?null:{t:now,x:e.clientX,y:e.clientY};
    /* 指の下に人物・物体がなくても、物体か関節を選んでいて輪が出ているときは、その物体・人物を動かす */
    if(dbl){const tg=pickAt(e)||(O()?{t:'obj',i:S.osel}:(S.sel&&F())?{t:'fig',i:S.cur}:null);if(tg){enterMove({t:tg.t,i:tg.i});return;}}
    if(S.mv){S.mv=null;draw();}
    const f=F();if(!f)return;const r=cv.getBoundingClientRect();let best=null,bd=1e9;for(const[b]of JOINTS){const m=f.marks[b];if(!m)continue;const p=m.position.clone().project(cam);const d=Math.hypot(r.left+(p.x+1)/2*r.width-e.clientX,r.top+(1-p.y)/2*r.height-e.clientY);if(d<bd){bd=d;best=b;}}
    if(bd<34)return selJoint(best);
    /* 関節の点から遠いときは、物体をタップしたか見る */
    if(S.objs.length){ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
      const h=ray.intersectObjects(S.objs.map(o=>o.G),true)[0];
      if(h){const i=S.objs.findIndex(o=>{let n=h.object;while(n){if(n===o.G)return true;n=n.parent;}return false;});if(i>=0){S.osel=i;selJoint(null);drawObjs();return;}}}
    selJoint(null);});
  const SYM={up:['clavicle','upperarm','lowerarm','hand'],low:['thigh','calf','foot']};
  $$('[data-sym]').forEach(b=>b.onclick=()=>{const f=F();if(!f)return;snap();const fr=b.dataset.from,to=fr==='l'?'r':'l';
    for(const n of SYM[b.dataset.sym]){const A=f.ang[n+'_'+fr],B=f.ang[n+'_'+to];if(A&&B)f.ang[n+'_'+to]=A.slice();}showAng();draw();
    toast3((b.dataset.sym==='up'?'上半身':'下半身')+'を'+(fr==='l'?'左→右':'右→左')+'に写しました');});
  $$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
  $$('[data-zoom]').forEach(b=>b.onclick=()=>{const v=cam.position.clone().sub(ctl.target);v.multiplyScalar(b.dataset.zoom>0?1/1.25:1.25);cam.position.copy(ctl.target).add(v);ctl.update();draw();});
  $$('[data-step]').forEach(b=>b.onclick=()=>{if(!S.sel)return toast3('先に関節を選んでください');snap();rotate(S.ax,+b.dataset.step);});
  /* 体の伸縮：足もと（いちばん低い所）の高さを変えないように、伸ばしたあと上下の位置を合わせる */
  const lowY=f=>{pose(f);let lo=1e9;eachV(f,3,v=>{if(v.y<lo)lo=v.y;});return lo;};
  const setScl=(f,i,v)=>{const lo=lowY(f);f.scl[i]=Math.max(.5,Math.min(2,Math.round(v*100)/100));const lo2=lowY(f);if(lo<1e8&&lo2<1e8)f.pos[1]=r4(f.pos[1]+lo-lo2);draw();};
  $$('[data-fk]').forEach(b=>b.onclick=()=>{const f=F();if(!f)return;snap();const i=+b.dataset.fk;setScl(f,i,f.scl[i]+(+b.dataset.d)*.05);});
  $$('[data-fv]').forEach(inp=>inp.onchange=()=>{const f=F();if(!f)return;const v=parseFloat(inp.value);if(!isFinite(v))return drawPos();snap();setScl(f,+inp.dataset.fv,v/100);});
  /* シークバー（v101）：位置・伸縮の数字の欄の左に付ける。なぞっている間は画面がすぐ変わり、戻すの記録は1回だけ取る。
     範囲（下の RG）の外の値も、▲▼ と数字では入れられる（シークバーは端で止まる） */
  {const RG={pv:[[-300,300],[-100,200],[-300,300]],fv:[[50,200],[50,200],[50,200]],'ov-p':[[-500,500],[-100,300],[-500,500]],'ov-s':[[10,400],[10,400],[10,400]]};
    $$('.p3pr input[type=number]').forEach(num=>{const ds=num.dataset;let key,i;
      if(ds.pv!=null){key='pv';i=+ds.pv;}else if(ds.fv!=null){key='fv';i=+ds.fv;}else if(ds.ov!=null){key='ov-'+ds.ov;i=+ds.oi;}else return;
      const r=RG[key]&&RG[key][i];if(!r)return;const rg=document.createElement('input');rg.type='range';rg.min=r[0];rg.max=r[1];rg.step=1;rg.className='p3rg';
      rg.setAttribute('aria-label',(num.getAttribute('aria-label')||'')+'のシークバー');num.before(rg);num._rg=rg;
      rg.oninput=()=>{if(!rg._s){snap();rg._s=1;}const v=+rg.value;num.value=v;
        if(key==='pv'){const f=F();if(f){f.pos[i]=v/100;draw();}}
        else if(key==='fv'){const f=F();if(f)setScl(f,i,v/100);}
        else{const o=O(),k=ds.ov;if(o){setOV(o,k,i,OK[k].read(v));draw();}}};
      rg.onchange=()=>{rg._s=0;draw();};});}
  /* ===== 体型の欄（v105） =====
     体型を変えたら、足もと（いちばん低い所）の高さが変わらないように上下の位置を合わせる */
  const setBodyAll=(f,b)=>{const lo=lowY(f);f.body=bodyClean(b);applyBody(f);const lo2=lowY(f);if(lo<1e8&&lo2<1e8)f.pos[1]=r4(f.pos[1]+lo-lo2);draw();};
  const setBody=(f,k,v)=>setBodyAll(f,Object.assign({},f.body,{[k]:v}));
  $$('[data-bk]').forEach(rg=>{rg.oninput=()=>{const f=F();if(!f)return;if(!rg._s){snap();rg._s=1;}const v=+rg.value;
      const num=rg.nextElementSibling;if(num)num.value=v;setBody(f,rg.dataset.bk,v/100);drawBody();};
    rg.onchange=()=>{rg._s=0;drawBody();};});
  $$('[data-bn]').forEach(i=>i.onchange=()=>{const f=F();if(!f)return;const v=parseFloat(i.value);if(!isFinite(v))return drawBody();snap();setBody(f,i.dataset.bn,v/100);i.blur();drawBody();});
  /* リセットボタン（v120）：バーのある行の数字の横に ↺。押すと、ふつうの値に戻す（数字の欄に入れて、いつもの処理を呼ぶ） */
  {const def=n=>{const d=n.dataset;if(d.pv!=null)return 0;if(d.fv!=null||d.bn!=null)return 100;if(d.ov!=null)return d.ov==='s'?100:0;if(d.rn!=null)return{op:60,sc:100,x:0,y:0}[d.rn];return null;};
    $$('.p3pr').forEach(row=>{const num=row.querySelector('input[type=number]');if(!num||!row.querySelector('input.p3rg'))return;const dv=def(num);if(dv==null)return;
      const b=document.createElement('button');b.type='button';b.className='p3rs';b.textContent='↺';b.title='ふつうの値に戻す';b.setAttribute('aria-label','ふつうの値（'+dv+'）に戻す');num.after(b);
      b.onclick=()=>{num.value=dv;num.dispatchEvent(new Event('change',{bubbles:true}));num.dispatchEvent(new Event('input',{bubbles:true}));};});}
  /* 保存した体型の入れ物（index.html から blib をもらう。なければこの端末の localStorage） */
  const BL=o.blib||{list:()=>{try{return JSON.parse(localStorage.getItem('p3bodies')||'[]');}catch(_){return[];}},
    save:it=>{const L=BL.list().filter(x=>x.id!==it.id);L.unshift(it);try{localStorage.setItem('p3bodies',JSON.stringify(L));}catch(_){toast3('保存できませんでした');}},
    del:id=>{try{localStorage.setItem('p3bodies',JSON.stringify(BL.list().filter(x=>x.id!==id)));}catch(_){}}};
  const useBody=(b,name)=>{const f=F();if(!f)return;snap();setBodyAll(f,b);drawBody();toast3(`人物${S.cur+1}を「${name}」の体型にしました`);};
  /* ===== 体型・持ち物のセット（v106）：{id,name,body,model,items?:[{id,name,scl,b,p,q}],def?:1|2} =====
     items：人物の体に付けた物体（b 部位の骨、p・q 骨の中の位置・向き）。items がない古いセットは体型だけ */
  const itemsOf=f=>{poseAll();return S.objs.filter(x=>x.att&&x.att.fig===f&&x.att.lp).map(x=>({id:x.id,name:x.name,scl:x.scl.map(v=>+v.toFixed(3)),b:x.att.b,p:x.att.lp.toArray().map(r4),q:x.att.lq.toArray().map(v=>+v.toFixed(5))}));};
  /* 入れかえるとき（v126）：人物を作り直すと、体に付けていた物体が外れて消えてしまうので、付けていた物体（人物の番号ごと）を覚えておき、
     作り直した同じ番号の人物に付け直す。呼び出したポーズに、その人物に付けた物体があるときは、そちらを使う（覚えた物は付けない） */
  const keepAtt=()=>{poseAll();return S.objs.filter(x=>x.att&&x.att.lp&&S.figs.includes(x.att.fig)).map(x=>({o:x,i:S.figs.indexOf(x.att.fig)}));};
  const reAtt=kept=>{const has=new Set(S.objs.filter(x=>x.att&&S.figs.includes(x.att.fig)).map(x=>S.figs.indexOf(x.att.fig)));let n=0;
    for(const k of kept){const f=S.figs[k.i];if(!f||has.has(k.i)||!f.bones[k.o.att.b]||S.objs.includes(k.o))continue;
      k.o.att.fig=f;k.o._wp=k.o.pos.slice();k.o._wr=k.o.rot.slice();scene.add(k.o.G);S.objs.push(k.o);n++;}
    if(n){drawObjs();draw();}return n;};
  /* 人物 f に付いている物体を外して、items を付ける */
  const putItems=async(f,items)=>{const old=S.objs.filter(x=>x.att&&x.att.fig===f);old.forEach(removeObj);S.objs=S.objs.filter(x=>!old.includes(x));S.osel=null;let miss=0;
    for(const it of items||[]){if(!f.bones[it.b])continue;try{const ob=await makeObj({id:it.id,name:it.name,scl:it.scl});
        ob.att={fig:f,b:it.b,lp:V().fromArray(it.p.map(Number)),lq:Q().fromArray(it.q.map(Number)).normalize()};ob._wp=ob.pos.slice();ob._wr=ob.rot.slice();scene.add(ob.G);S.objs.push(ob);}catch(e){miss++;}}
    if(miss)toast3(miss+'個の物体が見つかりませんでした（この端末に取り込まれていない glb です）');drawObjs();draw();};
  const useSet=async(it,f)=>{if(!f)return;snap();setBodyAll(f,it.body||{});if(Array.isArray(it.items))await putItems(f,it.items);drawBody();draw();};
  const itemSum=it=>Array.isArray(it.items)&&it.items.length?'<br>付けた物：'+it.items.map(x=>esc(x.name)+'（'+(ATTN[x.b]||x.b)+'）').join('・'):'';
  const drawBLib=()=>{const L=BL.list()||[],f=F();$('.p3blh').textContent=`体型・持ち物のセット（人物${S.cur+1}）`;
    $('.p3blist').innerHTML=L.length?L.map(it=>`<div class="p3it p3oit"><div><b>${it.def?`<span class="p3bdf">☆ 最初の人物${it.def}</span>`:''}${esc(it.name)}</b><small>${MODELS[it.model]?MODELS[it.model]+'・':''}${esc(bodySum(it.body))}${itemSum(it)}</small>
      <div class="p3row"><button type="button" class="btn sm" data-bput="${it.id}">人物${S.cur+1}に当てる</button><button type="button" class="btn ghost sm${it.def===1?' on':''}" data-bdef="${it.id}" data-n="1">☆ 最初の人物1</button><button type="button" class="btn ghost sm${it.def===2?' on':''}" data-bdef="${it.id}" data-n="2">☆ 最初の人物2</button>
      <button type="button" class="btn ghost sm" data-bover="${it.id}">上書き</button><button type="button" class="btn ghost sm" data-bren="${it.id}">名前を変える</button><button type="button" class="btn ghost sm" data-bdel="${it.id}">消す</button></div></div></div>`).join('')
      :'<p class="p3hint" style="padding:0 10px">まだありません。上の「今の人物を保存」で保存できます。</p>';
    el.querySelectorAll('[data-bdef]').forEach(b=>b.onclick=()=>{const n=+b.dataset.n,it=L.find(x=>x.id===b.dataset.bdef);if(!it)return;const on=it.def!==n;
      for(const x of L)if(x.def===n&&x!==it){const y=Object.assign({},x);delete y.def;BL.save(y);}
      const y=Object.assign({},it);if(on)y.def=n;else delete y.def;BL.save(y);drawBLib();
      toast3(on?`「${it.name}」を、最初の人物${n}に使います`:`最初の人物${n}に使うのをやめました`);});
    $('.p3bpre').innerHTML=BODY_PRE.map((it,i)=>`<div class="p3it p3oit"><div><b>${esc(it.name)}</b><small>${esc(bodySum(it.body))}</small><div class="p3row"><button type="button" class="btn sm" data-bpre="${i}">人物${S.cur+1}に当てる</button></div></div></div>`).join('');
    const find=b=>L.find(x=>x.id===b.dataset.bput||x.id===b.dataset.bover||x.id===b.dataset.bren||x.id===b.dataset.bdel);
    el.querySelectorAll('[data-bput]').forEach(b=>b.onclick=async()=>{const it=find(b);if(!it)return;$('.p3blib').hidden=true;await useSet(it,F());toast3(`人物${S.cur+1}に「${it.name}」を当てました`);});
    el.querySelectorAll('[data-bpre]').forEach(b=>b.onclick=()=>{const it=BODY_PRE[+b.dataset.bpre];if(!it)return;$('.p3blib').hidden=true;useBody(it.body,it.name);});
    el.querySelectorAll('[data-bover]').forEach(b=>b.onclick=()=>{const it=find(b);if(!it||!f||!confirm(`「${it.name}」を、人物${S.cur+1}の今の体型${$('.p3bwi').checked?'と付けた物':''}で上書きしますか？`))return;
      const y=Object.assign({},it,{body:bodyClean(f.body),model:f.model,updated:Date.now()});if($('.p3bwi').checked)y.items=itemsOf(f);else delete y.items;BL.save(y);drawBLib();toast3('「'+it.name+'」を上書きしました');});
    el.querySelectorAll('[data-bren]').forEach(b=>b.onclick=()=>{const it=find(b);if(!it)return;const nm=prompt('体型の名前',it.name);if(!nm||!nm.trim())return;BL.save(Object.assign({},it,{name:nm.trim()}));drawBLib();});
    el.querySelectorAll('[data-bdel]').forEach(b=>b.onclick=()=>{const it=find(b);if(!it||!confirm('「'+it.name+'」を消しますか？'))return;BL.del(it.id);drawBLib();});};
  $('.p3bnm').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();act.blibSave();}});
  $$('[data-size]').forEach(b=>b.onclick=()=>{const f=F();if(!f)return;snap();f.scale=Math.max(.6,Math.min(1.4,Math.round((f.scale+(+b.dataset.size)*.05)*100)/100));drawFigs();draw();});
  $$('[data-mv]').forEach(b=>b.onclick=()=>{const f=F();if(!f)return;snap();const i=+b.dataset.mv;f.pos[i]=+(f.pos[i]+(+b.dataset.d)*.05).toFixed(4);draw();});
  /* 人物の向き（v110）：▲▼ で 15° ずつ。長押ししてなぞっても回る */
  $$('[data-yaw]').forEach(b=>b.onclick=()=>{const f=F();if(!f)return;snap();f.yaw=wrapDeg((f.yaw||0)+(+b.dataset.yaw)*15);drawPos();draw();});
  $$('[data-tilt]').forEach(b=>b.onclick=()=>{const f=F();if(!f)return;snap();f.tilt=wrapDeg((f.tilt||0)+(+b.dataset.tilt)*15);drawPos();draw();});
  $$('[data-tv]').forEach(inp=>inp.onchange=()=>{const f=F();if(!f)return;const v=parseFloat(inp.value);if(!isFinite(v))return drawPos();snap();f.tilt=wrapDeg(v);drawPos();draw();});
  $$('[data-yv]').forEach(inp=>inp.onchange=()=>{const f=F();if(!f)return;const v=parseFloat(inp.value);if(!isFinite(v))return drawPos();snap();f.yaw=wrapDeg(v);drawPos();draw();});
  $$('[data-pv]').forEach(inp=>inp.onchange=()=>{const f=F();if(!f)return;const v=parseFloat(inp.value);if(!isFinite(v))return drawPos();snap();f.pos[+inp.dataset.pv]=v/100;draw();});
  /* 戻る前に聞く（v122）：左上の ✕ を押したとき、スマホの「戻る」で戻ろうとしたとき。保存して閉じるときは聞かない（leaving）。
     スマホの「戻る」は index.html の popstate で window.__p3dOk() を呼び、やめたら履歴を1つ足し直す */
  const LEAVE_Q='編集中のポーズは保存されません。戻りますか？';let leaving=false;
  window.__p3dOk=()=>leaving||confirm(LEAVE_Q);
  const act={
    close:()=>{if(!confirm(LEAVE_Q))return;leaving=true;history.back();},
    undo:()=>{const d=S.undo.pop();if(!d)return;S.redo.push(snapData());if(S.redo.length>UNDO)S.redo.shift();drawUndo();restore(d);},
    redo:()=>{const d=S.redo.pop();if(!d)return;S.undo.push(snapData());if(S.undo.length>UNDO)S.undo.shift();drawUndo();restore(d);},
    ref:()=>{const r=$('.p3ref');r.hidden=!r.hidden;if(!r.hidden)r.scrollIntoView({block:'nearest'});refApply();},
    refClose:()=>{$('.p3ref').hidden=true;$('.p3rpb').hidden=true;},
    refPaste:async()=>{try{if(!navigator.clipboard||!navigator.clipboard.read)throw 0;for(const it of await navigator.clipboard.read()){const t=it.types.find(x=>/^image\//.test(x));if(t){await refLoad(await it.getType(t));return;}}toast3('コピーした画像がありません。画像をコピーしてから押してください');}
      catch(_){const b=$('.p3rpb');b.hidden=false;b.textContent='';b.focus();toast3('出てきた枠を長押しして「貼り付け」を選んでください');}},
    refOff:()=>{if(REF.url)URL.revokeObjectURL(REF.url);if(REF.urlF&&REF.urlF!==REF.url)URL.revokeObjectURL(REF.urlF);REF.url=REF.urlF='';REF.w=REF.h=0;refApply();},
    refReset:()=>{Object.assign(REF,{sc:100,x:0,y:0});refApply();},
    look:()=>{S.depthView=!S.depthView;$('[data-a="look"]').textContent=S.depthView?'人形で見る':'深度で見る';draw();},
    resetJ:()=>{const f=F();if(!f||!S.sel)return;snap();f.ang[S.sel]=[0,0,0];if(S.sel==='Head'&&S.hlink&&f.ang.neck_01)f.ang.neck_01=[0,0,0];showAng();draw();},
    hlink:()=>{S.hlink=!S.hlink;const b=$('.p3hl');b.classList.toggle('on',S.hlink);b.textContent=S.hlink?'🔗 首と連動：オン':'首と連動：オフ';showAng();
      toast3(S.hlink?'頭を回すと、首もいっしょに回ります':'頭だけを回します');},
    /* 角度の制限をなくす・戻す（v103）。もう一度押すと、ふつうの範囲＋10° で止める形に戻る（今の角度はそのまま） */
    nolim:()=>{S.nolim=!S.nolim;const b=$('.p3nl');b.classList.toggle('on',S.nolim);b.textContent=S.nolim?'🔒 角度の制限を戻す':'🔓 角度の制限をなくす';showAng();
      toast3(S.nolim?'角度の制限をなくしました（関節はどこまでも回ります。輪はふつうの向きで出ます）':'角度の制限を戻しました');draw();},
    sclReset:()=>{const f=F();if(!f)return;snap();const lo=lowY(f);f.scl=[1,1,1];const lo2=lowY(f);if(lo<1e8&&lo2<1e8)f.pos[1]=r4(f.pos[1]+lo-lo2);draw();},
    resetAll:()=>{const f=F();if(!f)return;snap();for(const b in f.ang)f.ang[b]=[0,0,0];showAng();draw();},
    armsDown:()=>{const f=F();if(!f)return;snap();for(const b of['upperarm_l','upperarm_r'])if(f.ang[b])f.ang[b]=[0,0,0];showAng();draw();},
    ground:()=>{const f=F();if(!f)return;snap();toGround(f);draw();toast3('体のいちばん低い所を地面につけました');},
    /* v214：体ごと後ろへ90度倒して床に寝かせ、脚の方から見る（ポーズ（関節の角度）はそのまま） */
    /* 腰（pelvis）の場所は変えずに倒す（2人のときに、相手との位置がずれないように）。1人のときだけ、カメラを脚の方からにする（2人のときは今のカメラのまま） */
    lieBack:()=>{const f=F();if(!f)return;snap();tiltKeepHip(f,-90);drawPos();draw();if(S.figs.length<2)setView('feet');toast3(S.figs.length<2?'仰向けに倒しました（脚の方から見ています）':'仰向けに倒しました（腰の場所とカメラはそのまま）');},
    sitUp:()=>{const f=F();if(!f)return;snap();tiltKeepHip(f,0);drawPos();draw();if(S.figs.length<2)setView('front');toast3('体を起こしました');},
    addFig:async()=>{if(S.figs.length>=2)return;msg.hidden=false;msg.textContent='人形を読み込んでいます…';
      try{const a=S.figs[0];const gap=a?a.height*a.scale*.5:0;const side=a?a.frame.lf.clone().multiplyScalar(-gap):V();snap();
        /* 「☆ 最初の人物2」のセットがあれば、その人形・体型・付けた物で足す（v106） */
        const d2=(BL.list()||[]).find(x=>x.def===2);
        const f=await addFig({model:d2&&MODELS[d2.model]?d2.model:a&&a.model==='female'?'male':'female',body:d2?d2.body:null});f.pos[0]=+((a?a.pos[0]:0)+side.x).toFixed(4);f.pos[2]=+((a?a.pos[2]:0)+side.z).toFixed(4);S.cur=S.figs.indexOf(f);
        if(d2&&Array.isArray(d2.items)&&d2.items.length){pose(f);await putItems(f,d2.items);}if(d2)toast3(`「${d2.name}」で人物2を足しました`);}catch(e){toast3('人形を読み込めませんでした');}
      msg.hidden=true;selJoint(null);drawFigs();render();setView('front');},
    delFig:()=>{if(S.figs.length<2)return;snap();removeFig(F());S.figs.splice(S.cur,1);S.cur=0;selJoint(null);drawFigs();draw();},
    lib:()=>{$('.p3lib').hidden=false;drawLib();},
    libClose:()=>{$('.p3lib').hidden=true;},
    objLib:()=>{$('.p3olib').hidden=false;drawOLib();},
    objLibClose:()=>{$('.p3olib').hidden=true;},
    /* 体型（v105） */
    blib:()=>{$('.p3blib').hidden=false;drawBLib();},
    blibClose:()=>{$('.p3blib').hidden=true;},
    blibSave:()=>{const f=F();if(!f)return;const L=BL.list()||[],nm=$('.p3bnm').value.trim()||('セット '+(L.length+1)),wi=$('.p3bwi').checked,items=wi?itemsOf(f):null;
      BL.save({id:'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:nm,body:bodyClean(f.body),model:f.model,...(wi?{items}:{}),created:Date.now()});
      $('.p3bnm').value='';$('.p3bnm').blur();drawBLib();toast3('「'+nm+'」を保存しました'+(items&&items.length?`（付けた物 ${items.length}個）`:''));},
    bodyReset:()=>{const f=F();if(!f)return;if(!Object.keys(f.body||{}).length)return toast3('もうふつうの体型です');snap();setBodyAll(f,{});drawBody();toast3(`人物${S.cur+1}の体型をふつうに戻しました`);},
    bodyCopy:()=>{const f=F(),g=S.figs[1-S.cur];if(!f||!g)return;snap();setBodyAll(g,f.body);drawBody();toast3(`人物${S.cur+1}の体型を、人物${2-S.cur}にも写しました`);},
    libSave:()=>{if(!o.lib)return;const nm=$('.p3nm').value.trim()||('ポーズ '+((o.lib.list()||[]).length+1));const th=thumb();o.lib.save({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:nm,pose:poseData(),thumb:th,meta:S.meta||null,created:Date.now()});$('.p3nm').value='';drawLib();toast3('「'+nm+'」を保存しました');},
    save:async()=>{const b=await depthBlob(OW,OH);if(!b)return;o.onSave&&o.onSave(b,poseData(),metaOut());leaving=true;history.back();},
    swapFig:()=>{if(S.figs.length<2)return;snap();S.figs.reverse();S.cur=1-S.cur;selJoint(null);drawFigs();draw();toast3('人物1と人物2を入れかえました');},
    png:async()=>{const b=await depthBlob(OW,OH);if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='depth3d_'+Date.now()+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);}};
  $$('[data-a]').forEach(b=>{if(act[b.dataset.a])b.onclick=act[b.dataset.a];});
  /* 下絵の設定 */
  $('.p3rin').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)refLoad(f);};
  $('.p3rpb').addEventListener('input',e=>{e.target.textContent='';});
  $$('[data-rk],[data-rn]').forEach(inp=>inp.addEventListener('input',()=>{const k=inp.dataset.rk||inp.dataset.rn,v=parseFloat(inp.value);if(!isFinite(v))return;
    const lim={op:[10,100],sc:[20,300],x:[-100,100],y:[-100,100]}[k];REF[k]=Math.max(lim[0],Math.min(lim[1],Math.round(v)));refApply();}));
  $('.p3rfl').onchange=e=>{REF.flip=e.target.checked;refApply();};
  {const sh=()=>$$('[data-dlv]').forEach(b=>b.classList.toggle('on',+b.dataset.dlv===dlv));sh();
    $$('[data-dlv]').forEach(b=>b.onclick=()=>{dlv=+b.dataset.dlv;try{localStorage.setItem('p3dlv',String(dlv));}catch(_){}sh();for(const k in PRE_IMG)delete PRE_IMG[k];if(!S.depthView){S.depthView=true;$('[data-a="look"]').textContent='人形で見る';}draw();toast3('奥行きの明暗：'+DLV[dlv].ja);});}
  {const c=$('.p3sep');c.checked=sepOn;c.onchange=()=>{sepOn=c.checked;try{localStorage.setItem('p3sep',sepOn?'1':'0');}catch(_){}for(const k in PRE_IMG)delete PRE_IMG[k];draw();};}
  /* 保存したポーズの一覧 */
  /* 人物ごとのタグの欄（今の人物の順。入れるとすぐ人物に覚える） */
  const drawLTags=()=>{const box=$('.p3ltags');box.innerHTML=S.figs.map((f,i)=>`<label class="p3tg"><span>人物${i+1}（${MODELS[f.model]}）のタグ</span><input data-ltag="${i}" value="${esc(f.tags||'')}" placeholder="例：hand on hip, looking at viewer"></label>`).join('')
      +`<p class="p3hint" style="margin:4px 0 0">タグは人物ごとに、ポーズといっしょに保存されます。深度ポーズとして保存すると部品にも入り、シーンでは人物ごとにプロンプトに入ります。人物1・人物2の順は、人物の欄の「人物1 ⇄ 人物2」で入れかえられます。</p>`;
    box.querySelectorAll('[data-ltag]').forEach(inp=>inp.oninput=()=>{const f=S.figs[+inp.dataset.ltag];if(f)f.tags=inp.value.trim();});};
  /* 古い保存（タグが meta にだけある1人のポーズ）は、人物1のタグとして読む */
  const poseOf=it=>{const ps=JSON.parse(JSON.stringify(it.pose||{}));const fs=ps.figs||[];if(fs.length===1&&!fs[0].tags&&it.meta&&it.meta.tags)fs[0].tags=it.meta.tags;return ps;};
  const fmtPose=it=>{const fs=(it.pose&&it.pose.figs)||[],os=(it.pose&&it.pose.objs)||[];
    return fs.map(f=>(MODELS[f.model]||'人物')+(f.body&&Object.keys(f.body).length?'（体型あり）':'')).join('＋')+(os.length?'＋'+os.map(x=>x.name||'物体').join('・'):'')+(fs.some(f=>f.tags)?'<br>タグ：'+fs.map((f,i)=>f.tags?`人物${i+1} ${esc(f.tags)}`:'').filter(Boolean).join(' ／ '):'');};
  const drawLib=()=>{const L=(o.lib&&o.lib.list())||[];const box=$('.p3list');drawLTags();
    box.innerHTML=L.length?L.map(it=>{const n=((it.pose&&it.pose.figs)||[]).length;return `<div class="p3it">${it.thumb?`<img src="${it.thumb}" alt="">`:'<span class="p3noimg"></span>'}<div><b>${esc(it.name)}</b><small>${fmtPose(it)}</small>
      <div class="p3row"><button type="button" class="btn sm" data-ladd="${it.id}">足す</button><button type="button" class="btn ghost sm" data-lu="${it.id}">入れかえる</button>${n===1?`<button type="button" class="btn ghost sm" data-lone="${it.id}">形だけ当てる</button>`:''}<button type="button" class="btn ghost sm" data-ld="${it.id}">消す</button></div></div></div>`;}).join('')
      :'<p class="p3hint" style="padding:0 10px">まだありません。上の「今のポーズを保存」で保存できます。</p>';
    const pick=b=>{const it=L.find(x=>x.id===(b.dataset.ladd||b.dataset.lu||b.dataset.lone));if(it){$('.p3lib').hidden=true;snap();}return it;};
    /* 足す：今の人物・物体はそのまま、保存した人物（2人まで）と物体を横に足す */
    $$('[data-ladd]').forEach(b=>b.onclick=async()=>{const it=pick(b);if(!it)return;const skip=await addPose(poseOf(it));if(!S.meta)S.meta=it.meta||null;
      toast3('「'+it.name+'」を足しました'+(skip?'（人物は2人までなので、人物'+skip+'人は足していません）':''));});
    /* 入れかえる：保存したときと同じにする（人物・物体・カメラ） */
    $$('[data-lu]').forEach(b=>b.onclick=async()=>{const it=pick(b);if(!it)return;const ps=poseOf(it);ps.objs=ps.objs||[];
      const kept=keepAtt();await loadPose(ps,true);const n=reAtt(kept);S.meta=it.meta||null;toast3('「'+it.name+'」に入れかえました'+(n?'（体に付けていた物は、そのまま付けています）':''));});
    /* 形だけ当てる（1人のポーズ）：選んでいる人物に関節の角度とタグだけを当てる */
    $$('[data-lone]').forEach(b=>b.onclick=()=>{const it=pick(b);if(!it)return;const d=poseOf(it).figs[0];applyOne(d);if(d.tags&&F())F().tags=d.tags;S.meta=it.meta||null;toast3('「'+it.name+'」の形を人物'+(S.cur+1)+'に当てました');});
    $$('[data-ld]').forEach(b=>b.onclick=()=>{const it=L.find(x=>x.id===b.dataset.ld);if(!it||!confirm('「'+it.name+'」を消しますか？'))return;o.lib.del(it.id);drawLib();});
    /* タブ（v130）：最初からあるポーズ・保存したポーズ。開いたタブは覚えておく */
    const tabs=$$('[data-ltab]');$('[data-ltab="pre"]').textContent='最初からある（'+PRESETS.length+'）';$('[data-ltab="mine"]').textContent='保存した（'+L.length+'）';
    const showTab=t=>{libTab=t;tabs.forEach(b=>{const on=b.dataset.ltab===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});$$('[data-lpane]').forEach(p=>p.hidden=p.dataset.lpane!==t);try{localStorage.setItem('p3libTab',t);}catch(e){}};
    tabs.forEach(b=>b.onclick=()=>showTab(b.dataset.ltab));showTab(libTab);
    drawPre();};
  /* 最初からあるポーズ（v130）：カテゴリのボタンと、名前・タグで探す欄で絞り込み、絵を並べる。絵を押すと呼び出す */
  let libTab=(()=>{try{return localStorage.getItem('p3libTab')||'pre';}catch(e){return'pre';}})(),preCat='',preQ='';
  const PRE_CATS=[['glamour','グラマー',it=>it.g==='glamour'],['stand','立ち'],['sit','座り'],['wariza','横座り'],['kneel','膝立ち'],['squat','しゃがみ'],['lean','前かがみ'],['lie','寝そべり'],['other','その他']];
  const preHit=it=>{const c=PRE_CATS.find(x=>x[0]===preCat);if(c&&!(c[2]?c[2](it):it.cat===c[0]))return false;
    const q=preQ.trim().toLowerCase();return!q||q.split(/\s+/).every(w=>(it.name+' '+it.tags+' '+((PRE_CATS.find(x=>x[0]===it.cat)||[])[1]||'')+(it.g?' グラマー':'')).toLowerCase().includes(w));};
  const drawPre=()=>{const n=c=>PRESETS.filter(it=>c[2]?c[2](it):it.cat===c[0]).length;
    $('.p3chips').innerHTML=[['','すべて'],...PRE_CATS.filter(c=>n(c))].map(c=>`<button type="button" data-pcat="${c[0]}" class="${preCat===c[0]?'on':''}">${c[1]}${c[0]?` <small>${n(c)}</small>`:''}</button>`).join('');
    $$('[data-pcat]').forEach(b=>b.onclick=()=>{preCat=b.dataset.pcat;drawPre();});
    const ps=$('.p3ps');if(ps.value!==preQ)ps.value=preQ;ps.oninput=()=>{preQ=ps.value;drawPreList();};
    drawPreList();};
  const drawPreList=()=>{const idx=PRESETS.map((it,i)=>i).filter(i=>preHit(PRESETS[i]));
    $('.p3pre').innerHTML=idx.length?`<div class="p3grid">${idx.map(i=>{const it=PRESETS[i];return `<button type="button" class="p3card" data-pre="${i}" title="${esc(it.tags)}">${PRE_IMG[i]?`<img src="${PRE_IMG[i]}" alt="" data-pimg="${i}">`:`<span class="p3noimg" data-pimg="${i}"></span>`}<span>${esc(it.name)}</span></button>`;}).join('')}</div>`
      :'<p class="p3hint" style="padding:8px 0">当てはまるポーズがありません。</p>';
    makePreImgs();
    $$('[data-pre]').forEach(b=>b.onclick=async()=>{const it=PRESETS[+b.dataset.pre];if(!it)return;$('.p3lib').hidden=true;snap();
      applyOne(it.pose.figs[0]);if(F())F().tags=it.tags;S.meta={name:it.name,tags:it.tags,cat:it.cat};if(S.figs.length<2)setView(it.view||'front');toast3('「'+it.name+'」を呼び出しました'+(S.figs.length>1?'（人物'+(S.cur+1)+'に当てました）':''));});};
  /* 最初からあるポーズの絵：見えない人形を1体作り、ポーズを当てて、その人形だけを深度で描く */
  let preBusy=false;
  const makePreImgs=async()=>{if(preBusy)return;preBusy=true;
    try{for(let i=0;i<PRESETS.length;i++){if(PRE_IMG[i])continue;const it=PRESETS[i];const t=await makeFig(F()?F().model:'female');
        for(const m of Object.values(t.marks))markers.remove(m);for(const b in t.ang)t.ang[b]=it.pose.figs[0].a[b]?it.pose.figs[0].a[b].slice():[0,0,0];
        scene.add(t.G);toGround(t);const hide=[...S.figs,...S.objs],vis=hide.map(f=>f.G.visible);hide.forEach(f=>f.G.visible=false);
        const c2=cam.clone();c2.aspect=OW/OH;c2.updateProjectionMatrix();frameCam(c2,[t],it.view);PRE_IMG[i]=thumb([t],c2);
        hide.forEach((f,j)=>f.G.visible=vis[j]);scene.remove(t.G);
        const im=el.querySelector(`.p3pre [data-pimg="${i}"]`);if(im&&PRE_IMG[i])im.outerHTML=`<img src="${PRE_IMG[i]}" alt="" data-pimg="${i}">`;}}
    finally{preBusy=false;draw();}};
  /* 深度の画像：手前ほど白、背景は透明（作り方は上の「深度の画像の作り方」）。2倍で作って、縮めるときに輪郭の半透明も作る */
  /* figs と c2 を渡すと、その人物だけを、そのカメラで描く（最初からあるポーズの絵に使う） */
  const depthCanvas=(W,H,figs,c2)=>{if(!S.figs.length&&!figs)return null;poseAll();
    if(!c2){c2=cam.clone();c2.aspect=OW/OH;c2.updateProjectionMatrix();}
    const SS=2,w=W*SS,h=H*SS,z=measure(c2,w,h,figs),v=shade(z,w,h,SS);draw();
    const k=document.createElement('canvas');k.width=W;k.height=H;if(!v)return k;const g=k.getContext('2d'),d=g.createImageData(W,H),a=d.data;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0,c=0;for(let yy=0;yy<SS;yy++)for(let xx=0;xx<SS;xx++){const i=(y*SS+yy)*w+x*SS+xx;if(z[i]){s+=v[i];c++;}}
      if(!c)continue;const o=((H-1-y)*W+x)*4;a[o]=a[o+1]=a[o+2]=Math.round(s/c);a[o+3]=Math.round(255*c/(SS*SS));}/* 測った絵は下の行から並ぶので、上下を返す */
    g.putImageData(d,0,0);return k;};
  const depthBlob=(W,H)=>{const k=depthCanvas(W,H);return k?new Promise(r=>k.toBlob(r,'image/png')):Promise.resolve(null);};
  const thumb=(figs,c2)=>{const k=depthCanvas(120,137,figs,c2);if(!k)return null;const t=document.createElement('canvas');t.width=120;t.height=137;const g=t.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,120,137);g.drawImage(k,0,0);return t.toDataURL('image/jpeg',.8);};
  window.__p3dClose=()=>{window.__p3dClose=null;window.__p3dOk=null;window.removeEventListener('paste',onPaste,true);cancelAnimationFrame(raf);ctl.dispose();renderer.dispose();window.removeEventListener('resize',size);el.remove();};
  el.__dqk=DQKU;/* 確かめるとき用 */
  el.__api={figView,figKp,metaOut,draw,render,applyOne,setView,loadPose,cam,pickAt,scr,thumb:()=>thumb(),toGround:()=>{for(const f of S.figs)toGround(f);draw();}};/* 確かめるとき用 */
  window.addEventListener('resize',size);size();drawUndo();drawObjs();
  /* 新しく開いたとき：「☆ 最初の人物1」のセットがあれば、その人形・体型・付けた物ではじめる（v106） */
  const d1=!o.pose&&(BL.list()||[]).find(x=>x.def===1);
  await loadPose(o.pose||(d1?{figs:[{model:MODELS[d1.model]?d1.model:'female',body:d1.body}]}:null));
  if(d1&&S.figs[0]){if(Array.isArray(d1.items)&&d1.items.length){pose(S.figs[0]);await putItems(S.figs[0],d1.items);}toast3(`「${d1.name}」ではじめました`);}
  size();
}
