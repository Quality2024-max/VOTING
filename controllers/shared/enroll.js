const { generateRegistrationOptions, verifyRegistrationResponse } = require('@simplewebauthn/server');
const Voter = require('../../models/Voter');
const Credential = require('../../models/Credential');
const wa = require('../../utils/webauthn');
const AppError = require('../../utils/AppError');

// Fingerprint registration — admin aur BLO dono yahi use karte hain.
// loadVoter(req) voter return karta hai (ya error deta hai agar us user ko allowed nahi).
module.exports = (loadVoter) => ({
  // Step 2: registration options
  regOptions: async (req, res) => {
    const v = await loadVoter(req);
    const creds = await Credential.forVoter(v.id);
    const options = await generateRegistrationOptions({
      rpName: wa.rpName,
      rpID: wa.rp(req).rpID,
      userID: String(v.id),
      userName: v.voter_code,
      userDisplayName: v.name,
      attestationType: 'none',
      excludeCredentials: wa.allowList(creds),
      authenticatorSelection: { ...(wa.attachment ? { authenticatorAttachment: wa.attachment } : {}), userVerification: wa.userVerification, residentKey: 'preferred' },
    });
    wa.setChallenge(res, 'wa_reg', { ch: options.challenge, vid: v.id });
    res.json({ ok: true, options });
  },

  // Step 3: verify + store
  regVerify: async (req, res) => {
    const v = await loadVoter(req);
    const data = wa.readChallenge(req, 'wa_reg');
    if (!data || data.vid !== v.id) throw new AppError('Fingerprint session expired, try again', 400);

    let ver;
    try {
      ver = await verifyRegistrationResponse({
        response: req.body.attestation,
        expectedChallenge: data.ch,
        expectedOrigin: wa.rp(req).origins,
        expectedRPID: wa.rp(req).rpID,
        requireUserVerification: wa.userVerification === 'required',
      });
    } catch (e) {
      throw new AppError('Fingerprint registration failed: ' + e.message, 400);
    }
    if (!ver.verified || !ver.registrationInfo) throw new AppError('Fingerprint could not be verified', 400);

    const { credentialID, credentialPublicKey, counter } = ver.registrationInfo;
    const transports = (req.body.attestation?.response?.transports || []).join(',');
    await Credential.add({
      voterId: v.id,
      credentialId: wa.toB64u(credentialID),
      publicKey: wa.toB64u(credentialPublicKey),
      counter,
      transports,
      label: String(req.body.label || 'Mobile device').slice(0, 100),
    });
    if (v.status === 'pending') await Voter.setStatus(v.id, 'active');
    wa.clearChallenge(res, 'wa_reg');
    res.json({ ok: true, code: v.voter_code });
  },
});
