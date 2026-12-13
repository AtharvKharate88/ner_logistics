import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motionAllowed } from "./motion";

/**
 * Inside `ref`: [data-reveal] blocks rise into view once, [data-bar] bars fill,
 * and [data-count] numbers count up. Without motion everything is simply shown.
 */
export function useReveal(ref) {
  useEffect(() => {
    if (!ref.current || !motionAllowed()) return undefined;
    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      const onceAt = (trigger) => ({ trigger, start: "top 85%", once: true });

      gsap.utils.toArray("[data-reveal]").forEach((element) => {
        gsap.from(element, { y: 36, autoAlpha: 0, duration: 0.9, ease: "power3.out", scrollTrigger: onceAt(element) });
      });

      gsap.utils.toArray("[data-bar]").forEach((element) => {
        gsap.from(element, { scaleX: 0, transformOrigin: "left", duration: 1.1, ease: "power3.out", scrollTrigger: onceAt(element) });
      });

      gsap.utils.toArray("[data-count]").forEach((element) => {
        const target = Number(element.dataset.count);
        const counter = { value: 0 };
        gsap.to(counter, {
          value: target,
          duration: 1.4,
          ease: "power2.out",
          scrollTrigger: onceAt(element),
          onUpdate: () => {
            element.textContent = Math.round(counter.value).toLocaleString("en-IN");
          },
        });
      });
    }, ref);

    return () => context.revert();
  }, [ref]);
}
