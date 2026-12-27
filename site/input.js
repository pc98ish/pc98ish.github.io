// Pure helpers for mobile tilt controls. 0=portrait, 90 and 270=landscape.
export function lateral(beta,gamma,angle){
  if(!Number.isFinite(beta)||!Number.isFinite(gamma))return null;
  const a=((angle%360)+360)%360;
  return a===90?beta:a===270?-beta:a===180?-gamma:gamma;
}
export function direction(value,previous,threshold){
  const release=threshold*0.65;
  if(value<=-threshold)return -1;
  if(value>=threshold)return 1;
  if(previous===-1&&value<=-release)return -1;
  if(previous===1&&value>=release)return 1;
  return 0;
}
