// The title screen works with the phone held any way up. Playing in the field view doesn't: style.css shows "Turn your phone" over it.
// Every version but the classic one loads this right after its page; <html> has the class "titled" for as long as the title screen is up.
(function(){
const root=document.documentElement,t=document.querySelector('#title');let was=null;
function look(){const on=t.classList.contains('on');if(on===was)return;was=on;root.classList.toggle('titled',on);
 // pressing Play locks a full-screen phone sideways for the field view; back on the title it may turn again
 if(on)try{if(document.fullscreenElement&&root.classList.contains('touch')&&screen.orientation)screen.orientation.unlock()}catch(e){}}
new MutationObserver(look).observe(t,{attributes:true,attributeFilter:['class']});look();
})();
