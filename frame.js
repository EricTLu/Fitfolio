// Secondary safeguard for hosts that cannot send frame-ancestors.
if(window.top!==window.self){
  document.documentElement.hidden=true
  window.stop()
}
