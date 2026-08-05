function fadeout()
{
   _visible = true;
   _alpha = 0;
   onEnterFrame = function()
   {
      _alpha = _alpha + 10;
      if(_alpha >= 100)
      {
         delete onEnterFrame;
         _parent.after_fadeout();
      }
   };
}
stop();
alpha = 100;
onEnterFrame = function()
{
   _alpha = _alpha - 10;
   if(_alpha <= 0)
   {
      delete onEnterFrame;
      _parent.after_fadein();
      _visible = false;
   }
};
