import MobileNotice from "@/components/MobileNotice";
import Platform from "@/components/Platform";
import Splash from "@/components/Splash";

const splashBoot = `(function(){
  if (window.__eddenSplash) return;
  var state = { dismissed: false, gone: false, dismiss: function(){} };
  window.__eddenSplash = state;
  function root(){ return document.getElementById("edden-splash"); }
  function dismiss(){
    if (state.dismissed) return;
    state.dismissed = true;
    var el = root();
    if (el) {
      el.classList.add("splash-screen-fade");
      el.style.pointerEvents = "none";
    }
    window.dispatchEvent(new Event("edden-splash-dismiss"));
    window.setTimeout(function(){
      state.gone = true;
      var node = root();
      if (node) {
        node.setAttribute("data-gone", "1");
        node.style.display = "none";
        node.style.pointerEvents = "none";
      }
      window.dispatchEvent(new Event("edden-splash-gone"));
    }, 420);
  }
  state.dismiss = dismiss;
  document.addEventListener("pointerdown", function(){
    if (state.gone || state.dismissed) return;
    if (!root()) return;
    dismiss();
  }, true);
  window.addEventListener("keydown", function(event){
    if (event.key === "Escape") dismiss();
  }, true);
  window.setTimeout(dismiss, 3500);
})();`;

export default function Home() {
  return (
    <>
      <Platform />
      <Splash />
      <MobileNotice />
      <script dangerouslySetInnerHTML={{ __html: splashBoot }} />
    </>
  );
}
