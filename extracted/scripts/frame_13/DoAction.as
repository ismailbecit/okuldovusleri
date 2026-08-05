stop();
btCancel.onRollOver = function()
{
   mcStage.clickable = 0;
};
btCancel.onRollOut = btCancel.onDragOut = function()
{
   mcStage.clickable = 1;
};
btCancel.onRelease = function()
{
   mcStage.cancel_pickup();
};
