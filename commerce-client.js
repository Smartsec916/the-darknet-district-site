export const base = ['localhost', '127.0.0.1'].includes(location.hostname) ? '' : 'https://the-darknet-district-site.onrender.com';

export async function account() {
  const {auth, provider, signInWithPopup} = await import('/firebase-auth.js');
  await auth.authStateReady();
  if (auth.currentUser && !auth.currentUser.isAnonymous) return auth.currentUser;
  const identity = await import('/district-identity.js');
  await identity.completeEmailLink();
  if (auth.currentUser && !auth.currentUser.isAnonymous) return auth.currentUser;
  return new Promise((resolve, reject) => {
    const dialog = el('dialog',null,document.body);
    dialog.className = 'direct-dialog';
    el('h2','Sign in to your store account',dialog);
    const status = el('p','Use your checkout email to recover earlier purchases.',dialog);
    status.setAttribute('role','status');
    const google = el('button','Continue with Google',dialog);
    google.onclick = async () => {
      try {
        const user = auth.currentUser?.isAnonymous ? await identity.secureWithGoogle() : (await signInWithPopup(auth, provider)).user;
        if (user) {resolve(user);dialog.close();}
      } catch (e) {status.textContent=e.message;}
    };
    const label = el('label','Email address ',dialog);
    const email = el('input',null,label);email.type='email';email.autocomplete='email';email.required=true;
    el('button','Email me a sign-in link',dialog).onclick=async()=>{
      if (!email.reportValidity()) return;
      try {await identity.sendEmailLink(email.value);status.textContent='Open the sign-in link in your email, then continue checkout.';}
      catch(e){status.textContent=e.message;}
    };
    el('button','Close',dialog).onclick=()=>dialog.close();
    dialog.onclose=()=>{dialog.remove();reject(Error('Sign in to continue.'));};
    dialog.showModal();
  });
}

export async function api(path, data, authenticated = true, binary = false) {
  const headers = {};
  if (authenticated) headers.Authorization = 'Bearer ' + await (await account()).getIdToken();
  if (data !== undefined) headers['Content-Type'] = data instanceof Blob ? data.type : 'application/json';
  const response = await fetch(base + '/api/commerce/' + path, {
    method: data === undefined ? 'GET' : 'POST', headers,
    body: data === undefined ? undefined : data instanceof Blob ? data : JSON.stringify(data)
  });
  if (!response.ok) throw Error((await response.json().catch(() => ({}))).error || 'The store could not complete this request.');
  return binary ? response.blob() : response.json();
}

export function el(tag, text, parent) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (parent) parent.append(element);
  return element;
}

export const money = cents => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(cents / 100);
