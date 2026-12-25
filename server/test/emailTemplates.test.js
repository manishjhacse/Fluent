import test from 'node:test';
import assert from 'node:assert/strict';
import { welcome, otpEmail, passwordChanged, receipt } from '../src/utils/emailTemplates.js';

const user = { name: '<Sam> & Co', email: 'sam@example.com' };

test('all transactional emails include mobile HTML and plain text', () => {
  for (const mail of [welcome(user), otpEmail('012345'), otpEmail('012345', 'reset'), passwordChanged(user), receipt(user, 1, 10)]) {
    assert.match(mail.html, /cid:fluent-logo/);
    assert.match(mail.html, /@media screen/);
    assert.match(mail.html, /mailto:jhamanish.cse25@gmail.com/);
    assert.doesNotMatch(mail.html, /<Sam>|undefined/);
    assert.match(mail.text, /Fluent/);
    assert.doesNotMatch(mail.text, /<table|<div/);
  }
  assert.match(welcome(user).html, /&lt;Sam&gt; &amp; Co/);
  assert.match(passwordChanged(user).html, /\/forgot-password"/);
});

test('verification and reset codes preserve leading zeroes and stay out of subjects', () => {
  for (const type of ['verification', 'reset']) {
    const message = otpEmail('012345', type);
    assert.equal(message.tag, type);
    assert.doesNotMatch(message.subject, /012345/);
    assert.match(message.html, />012345</);
    assert.match(message.text, /012345 .*10 minutes/);
  }
});

test('payment receipts use rupees and include the payment reference', () => {
  const message = receipt(user, 125, 1250, 'pay_sample');
  for (const body of [message.html, message.text]) {
    assert.match(body, /₹1,250/);
    assert.match(body, /pay_sample/);
    assert.match(body, /₹10/);
    assert.match(body, /dashboard\/billing/);
  }
  assert.match(receipt(user, 1, 10).text, /1 credit to/);
});
