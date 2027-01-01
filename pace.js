// Set basis to 'stations' for one eased step per encounter, including repeats.
export const pace = {basis:'time', warmup:10, double:30, interval:30,
 secondsPerStation:1.6, transition:.4, cap:4};

export function multiplier(seconds, passed=0, sincePass=0, config=pace){
 const {basis,warmup,double,interval,secondsPerStation,transition}=config;
 if(seconds<=warmup)return 1;
 let t=seconds;
 if(basis==='stations'){
  const f=Math.min(1,sincePass/transition);
  const progress=Math.max(0,passed-1+f*f*(3-2*f));
  t=Math.max(warmup,progress*secondsPerStation);
 }
 const slope=2/interval;
 if(t<double){
  // Cubic Hermite join with zero initial slope and the cruising acceleration.
  const x=(t-warmup)/(double-warmup);
  return 1+x*x*(3-2*x+(x-1)*(double-warmup)*slope);
 }
 const end=double+(config.cap-2)/slope;
 if(t>=end)return config.cap;
 // Ease the last two seconds into a flat ceiling without a jerk in speed.
 if(t>end-2){
  const x=(end-t)/2;
  return config.cap-2*slope*x*x*(2-x);
 }
 return 2+(t-double)*slope;
}
