import { useEffect } from 'react';
import Hero from '../sections/Hero';
import About from '../sections/CollageAbout';
import ImageGridZoom from '../sections/ImageGridZoom';
import Explorer from '../sections/Explorer';
import Divisions from '../sections/Divisions';
import Statement from '../sections/Statement';
import InsideGallery from '../sections/InsideGallery';
import MarqueeReveal from '../sections/MarqueeReveal';

export default function Home() {
  useEffect(() => { document.title = 'ORIEL — Architects & Builders'; }, []);
  // flow: hero -> About -> image grid zoom -> rest
  return (<><Hero />
  <About />
  <ImageGridZoom />
  {/* <MarqueeReveal /> */}
  <Explorer />
  <Divisions />
  <Statement />
  <InsideGallery /></>);
}
