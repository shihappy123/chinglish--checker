/* 规则库回归测试：node tests/engine.test.js */
'use strict';

const assert = require('assert');
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));

let pass = 0;
let fail = 0;

function ids(text) {
  return E.analyze(text).matches.map((h) => h.rule.id);
}

function ok(text, id, note) {
  const got = ids(text);
  if (got.includes(id)) {
    pass++;
    console.log('  ok   ' + (note || id));
  } else {
    fail++;
    console.log('  FAIL ' + (note || id) + '  ← 未命中：' + JSON.stringify(text) + ' 实际: ' + JSON.stringify(got));
  }
}

function none(text, note) {
  const got = ids(text);
  if (got.length === 0) {
    pass++;
    console.log('  ok   ' + (note || '无命中'));
  } else {
    fail++;
    console.log('  FAIL ' + (note || '无命中') + '  ← 误报 ' + JSON.stringify(got) + ' in ' + JSON.stringify(text));
  }
}

console.log('\n[必须命中的中式表达]');
ok('There have many students in the park.', 'there-have');
ok('Although he is young, but he is brave.', 'although-but');
ok('Because it rained, so we stayed at home.', 'because-so');
ok('I and Tom went to the cinema.', 'i-and-x');
ok('You must to finish your homework.', 'modal-to');
ok('I think not.', 'i-think-not');
ok('How to say this in English?', 'how-to-say');
ok('What is your meaning?', 'what-meaning');
ok('I am agree with you.', 'am-agree');
ok('People is very friendly here.', 'people-is');
ok("He don't like coffee.", 'he-dont');
ok('Everyone are here now.', 'everyone-are');
ok('She is one of my best friend.', 'one-of-singular');
ok('This is more better.', 'more-better');
ok('Yesterday I go to the park.', 'yesterday-tense');
ok('I will be go tomorrow.', 'will-be-verb');
ok('I very like this song.', 'very-verb');
ok('Please open the light.', 'open-device');
ok('He wants to play computer all day.', 'play-computer');
ok('You should eat medicine twice a day.', 'eat-medicine');
ok('Can you borrow me your pen?', 'borrow-me');
ok('Please say me the truth.', 'say-me');
ok('We discussed about the plan.', 'discuss-about');
ok('I will contact with you later.', 'contact-with');
ok('She married with a doctor.', 'marry-with');
ok('He returned back home.', 'return-back');
ok('Please repeat again.', 'repeat-again');
ok('They entered into the room.', 'enter-into');
ok('I can play piano.', 'play-instrument');
ok('We play the basketball after school.', 'play-sport');
ok('Let us go to park.', 'go-to-place');
ok('I visited the China last year.', 'the-country');
ok('I go to the school by bus.', 'go-to-the');
ok('I am student.', 'i-am-a-job');
ok('He is a Chinese.', 'a-chinese');
ok('We will meet in the weekend.', 'in-weekend');
ok('I get up early on the morning.', 'on-the-morning');
ok('I went to Beijing in last year.', 'in-last');
ok('We arrived to the station at six.', 'arrive-to');
ok('I am interested about history.', 'interested-about');
ok('It depends of the weather.', 'depend-of');
ok('She is good in English.', 'good-at');
ok('According to me, it is wrong.', 'according-to-me');
ok('I am boring in this class.', 'boring-bored');
ok('He speaks English very good.', 'verb-good');
ok('I very happy today.', 'i-very-adj');
ok('Very much thanks for your help.', 'very-much-thanks');
ok('He gave me many informations.', 'uncountable-plural');
ok('I do not have many money.', 'many-uncountable');
ok('How many money do you need?', 'how-many-uncountable');
ok('There are much people here.', 'much-countable');
ok('It is very perfect.', 'very-absolute');
ok('I went there with my friends together.', 'together-redundant');
ok('In a word, we should try our best.', 'in-a-word');
ok('As we all know, practice makes perfect.', 'as-we-all-know');
ok('With the development of society, things change.', 'with-development');
ok('Last but not least, we must act.', 'last-but-not-least');
ok('Good morning, teacher!', 'teacher-address');
ok('Teacher Wang is very kind.', 'teacher-surname');
ok('My English is poor, so I want to improve it.', 'english-poor');
ok('他说 English is fun, 我很喜欢。', 'cn-chars');

console.log('\n[必须不误报的正确表达]');
none('I am a Chinese student.', '形容词修饰名词');
none('He and I went to the park yesterday.', '正确并列语序');
none('Although it was hot, we were happy.', '只用 although');
none('She plays the piano and he plays basketball.', '乐器/球类冠词都对');
none('I am interested in English and good at it.', '介词正确');
none('There are many students in the park.', 'there be 正确');
none('I really like this song.', 'really 修饰动词');
none('I am bored in this class.', 'bored 正确');
none('We arrived at the station at six.', 'arrive at 正确');
none('It depends on the weather.', 'depend on 正确');
none('I am still working on my English.', '地道说法');
none('Please turn on the light.', 'turn on 正确');
none('I went to Beijing last year.', 'last year 不加介词');
none('The United States is a big country.', 'the United States 例外');
none('In the morning of May 1st, we left.', 'on the morning of 才用 on，这里 in 也算通');
none('The report says the number of students is rising.', '普通句子');

console.log('\n[评分与改写]');
{
  const r = E.analyze('I very like English. There have many people.');
  assert.ok(r.index > 0 && r.index <= 99, '指数应在 1–99 之间');
  assert.strictEqual(r.matches.length, 2);
  pass++; console.log('  ok   指数范围 ' + r.index);
}
{
  const r = E.analyze('He and I went home.');
  assert.strictEqual(r.index, 0, '干净文本指数应为 0');
  assert.strictEqual(r.grade.name, '母语感');
  pass++; console.log('  ok   干净文本指数为 0');
}
{
  const r = E.analyze('Please open the light.');
  const w = E.rewrite(r);
  assert.strictEqual(w.text, 'Please turn on the light.');
  pass++; console.log('  ok   改写：' + w.text);
}
{
  const r = E.analyze('Although it was hot, but we were happy.');
  const w = E.rewrite(r);
  assert.ok(!/,\s*but\b/.test(w.text), 'but 应被删除');
  assert.ok(/hot,\s+we/.test(w.text), '删除后不应留下双空格');
  pass++; console.log('  ok   改写：' + w.text);
}
{
  const r = E.analyze('In the weekend, I read books.');
  const w = E.rewrite(r);
  assert.ok(/^On the weekend/.test(w.text), '句首大写应保留');
  pass++; console.log('  ok   改写：' + w.text);
}
{
  assert.strictEqual(E.wordCount("I don't like it."), 4);
  assert.strictEqual(E.sentenceCount('One. Two! Three?'), 3);
  pass++; console.log('  ok   词数/句数统计');
}
{
  const r = E.analyze('Please open the light.');
  const t = E.toPlainText(r);
  assert.ok(t.includes('turn on the light'), '报告应包含建议');
  pass++; console.log('  ok   纯文本报告');
}

console.log('\n规则总数：' + E.RULES.length);
console.log('通过 ' + pass + ' / 失败 ' + fail + '\n');
if (fail > 0) process.exit(1);
