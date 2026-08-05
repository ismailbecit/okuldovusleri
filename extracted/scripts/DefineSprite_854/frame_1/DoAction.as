function appear(px, py)
{
   _X = px;
   _Y = py;
   _visible = true;
}
function clicked()
{
   cnt = 0;
   onEnterFrame = function()
   {
      _visible = !(cnt % 2) ? false : true;
      cnt++;
      if(cnt >= 7)
      {
         delete onEnterFrame;
      }
   };
}
stop();
_visible = false;
