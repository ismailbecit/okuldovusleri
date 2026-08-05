function start_mes(mes, w)
{
   wait = w;
   _visible = true;
   _alpha = 0;
   tf.text = mes;
   _root.sndMessage.start();
   t = getTimer();
   onEnterFrame = function()
   {
      _alpha = _alpha + 10;
      if(_alpha < 100)
      {
         return undefined;
      }
      if(wait <= 0)
      {
         delete onEnterFrame;
         return undefined;
      }
      if(getTimer() > t + 5000)
      {
         delete onEnterFrame;
         _visible = false;
      }
   };
}
stop();
_alpha = 0;
_visible = false;
