ld = _parent.getBytesLoaded();
tt = _parent.getBytesTotal();
per = 100 * ld / tt;
bar._xscale = per;
tf.text = Math.floor(per) + "%";
if(per < 100)
{
   gotoAndPlay(1);
}
