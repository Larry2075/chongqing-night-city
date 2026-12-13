// Explicitly relinquish large private scratch buffers once the owning
// algorithm has consumed every byte. Older browsers collect them normally.
// Never pass a view backed by a map, a live attribute or a shared packet.
export function releaseScratch(view){
  const buffer=view.buffer;
  if(buffer.byteLength>=32768&&buffer.transfer&&view.byteLength===buffer.byteLength)buffer.transfer(0);
}
