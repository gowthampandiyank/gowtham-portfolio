import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Lightweight decorative 3D analytics object for the home hero.
 * The main object floats continuously; its position and orientation respond
 * to the hero's scroll progress through GSAP ScrollTrigger.
 */
export const ThreeHeroScene: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    const hero = mount?.parentElement;
    if (!mount || !hero) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmallScreen = window.matchMedia('(max-width: 767px)').matches;
    if (isSmallScreen) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0, 7.4);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.opacity = '0.76';
    mount.appendChild(renderer.domElement);

    const root = new THREE.Group();
    root.position.set(1.55, 0.05, 0);
    scene.add(root);

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.82, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xe54835,
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 0.9,
        clearcoatRoughness: 0.18,
        flatShading: true,
      }),
    );
    root.add(core);

    const edgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(core.geometry),
      new THREE.LineBasicMaterial({ color: 0xffc1b8, transparent: true, opacity: 0.62 }),
    );
    core.add(edgeLines);

    const orbitMaterials = [
      new THREE.MeshBasicMaterial({ color: 0xe54835, transparent: true, opacity: 0.58 }),
      new THREE.MeshBasicMaterial({ color: 0x8b929e, transparent: true, opacity: 0.34 }),
      new THREE.MeshBasicMaterial({ color: 0xe54835, transparent: true, opacity: 0.24 }),
    ];
    const orbits = [
      new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.009, 8, 140), orbitMaterials[0]),
      new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.006, 8, 140), orbitMaterials[1]),
      new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.005, 8, 140), orbitMaterials[2]),
    ];
    orbits[0].rotation.set(1.02, 0.22, 0.2);
    orbits[1].rotation.set(0.38, 1.05, -0.42);
    orbits[2].rotation.set(1.42, -0.48, 0.62);
    orbits.forEach((orbit) => root.add(orbit));

    const particleGeometry = new THREE.SphereGeometry(0.035, 10, 10);
    const particleMaterial = new THREE.MeshBasicMaterial({ color: 0xe54835 });
    const particles = new THREE.Group();
    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2;
      const particle = new THREE.Mesh(particleGeometry, particleMaterial);
      particle.position.set(Math.cos(angle) * 1.56, Math.sin(angle) * 0.72, Math.sin(angle * 2) * 0.32);
      particles.add(particle);
    }
    root.add(particles);

    scene.add(new THREE.AmbientLight(0xffffff, 1.45));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xe54835, 8, 9);
    rimLight.position.set(-2, -1, 3);
    scene.add(rimLight);

    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const context = gsap.context(() => {
      if (!reduceMotion) {
        gsap.timeline({
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: 1.15,
            invalidateOnRefresh: true,
          },
        })
          .to(root.rotation, { y: Math.PI * 1.15, x: 0.48, z: -0.24, ease: 'none' }, 0)
          .to(root.position, { y: 0.92, z: -1.1, ease: 'none' }, 0)
          .to(root.scale, { x: 0.76, y: 0.76, z: 0.76, ease: 'none' }, 0);
      }
    }, mount);

    let frameId = 0;
    const clock = new THREE.Clock();
    const render = () => {
      const elapsed = clock.getElapsedTime();
      if (!reduceMotion) {
        core.rotation.x = Math.sin(elapsed * 0.34) * 0.16;
        core.rotation.y += 0.0028;
        particles.rotation.y -= 0.0015;
      }
      renderer.render(scene, camera);
      if (!reduceMotion) frameId = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(frameId);
      context.revert();
      observer.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      orbitMaterials.forEach((material) => material.dispose());
      particleGeometry.dispose();
      particleMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="three-hero-scene absolute inset-0 z-[1] pointer-events-none overflow-hidden"
    />
  );
};
